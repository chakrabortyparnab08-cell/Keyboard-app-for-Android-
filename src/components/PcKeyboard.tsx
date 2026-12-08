import { useRef, useState } from 'react';
import {
  ClipboardList,
  Smile,
  Hash,
  Move,
  AlignLeft,
  AlignRight,
  Maximize2,
  FunctionSquare,
  CornerDownLeft,
  Delete,
  ArrowUp,
  ChevronRight,
} from 'lucide-react';
import {
  ClipboardItem,
  KeyboardSettings,
  KeyDef,
  LockMap,
  MacroDef,
  ModifierKey,
  ModifierMap,
} from '../types/keyboard';
import {
  buildMainRows,
  EMOJI_SETS,
  FUNCTION_ROW,
  KEYBOARD_THEMES,
  NAV_CLUSTER_ROWS,
  NUMPAD_ROWS,
} from '../data/layouts';

interface PcKeyboardProps {
  settings: KeyboardSettings;
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  modifiers: ModifierMap;
  locks: LockMap;
  pressedKeyIds: Set<string>;
  onKeyPress: (key: KeyDef) => void;
  onToggleModifier: (mod: ModifierKey, lock?: boolean) => void;
  onToggleLock: (lock: keyof LockMap) => void;
  onCursorScrub: (dx: number, dy: number) => void;
  onInsertText: (text: string) => void;
  onRunMacro: (macro: MacroDef) => void;
  macros: MacroDef[];
  clipboard: ClipboardItem[];
  drawer: 'none' | 'clipboard' | 'emoji' | 'trackpad';
  onChangeDrawer: (drawer: 'none' | 'clipboard' | 'emoji' | 'trackpad') => void;
}

export function PcKeyboard({
  settings,
  onUpdateSettings,
  modifiers,
  locks,
  pressedKeyIds,
  onKeyPress,
  onToggleModifier,
  onToggleLock,
  onCursorScrub,
  onInsertText,
  onRunMacro,
  macros,
  clipboard,
  drawer,
  onChangeDrawer,
}: PcKeyboardProps) {
  const theme = KEYBOARD_THEMES[settings.theme];
  const [emojiCategory, setEmojiCategory] = useState(0);
  const [longPressKey, setLongPressKey] = useState<KeyDef | null>(null);
  const [previewKey, setPreviewKey] = useState<{ id: string; label: string } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  // Spacebar cursor slide tracking
  const spaceDragStartX = useRef<number | null>(null);
  const spaceMovedRef = useRef(false);
  const spaceAccumX = useRef(0);

  // 2D Trackpad tracking
  const trackpadLast = useRef<{ x: number; y: number } | null>(null);
  const trackpadAccum = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const shiftActive = modifiers.shift !== 'off';
  const fnActive = modifiers.fn !== 'off';
  const altActive = modifiers.alt !== 'off';
  const isUpperAlpha = shiftActive !== locks.caps;

  const includeBottomArrows = settings.formFactor !== 'compact-75';
  const mainRows = buildMainRows(settings.keymap, includeBottomArrows);

  const showSideCluster =
    settings.formFactor === 'full-104' ||
    settings.formFactor === 'tkl-80' ||
    settings.showNumpad;

  const handedWrapperClass =
    settings.handedMode === 'left'
      ? 'mr-auto max-w-[92%] sm:max-w-[78%]'
      : settings.handedMode === 'right'
      ? 'ml-auto max-w-[92%] sm:max-w-[78%]'
      : 'w-full';

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleKeyPointerDown = (key: KeyDef, e: React.PointerEvent) => {
    if (key.id === 'Space') {
      spaceDragStartX.current = e.clientX;
      spaceMovedRef.current = false;
      spaceAccumX.current = 0;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      return;
    }

    longPressTriggeredRef.current = false;
    setPreviewKey({ id: key.id, label: resolvePrimaryLabel(key) });

    if (key.longPressChars && key.longPressChars.length > 0) {
      clearLongPress();
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        setLongPressKey(key);
        setPreviewKey(null);
      }, 360);
    }
  };

  const handleKeyPointerMove = (key: KeyDef, e: React.PointerEvent) => {
    if (key.id !== 'Space' || spaceDragStartX.current === null) return;
    const dx = e.clientX - spaceDragStartX.current;
    spaceDragStartX.current = e.clientX;
    spaceAccumX.current += dx;

    const threshold = 14;
    if (Math.abs(spaceAccumX.current) >= threshold) {
      spaceMovedRef.current = true;
      const steps = Math.trunc(spaceAccumX.current / threshold);
      spaceAccumX.current -= steps * threshold;
      onCursorScrub(steps, 0);
    }
  };

  const handleKeyPointerUp = (key: KeyDef) => {
    clearLongPress();
    setPreviewKey(null);

    if (key.id === 'Space') {
      const moved = spaceMovedRef.current;
      spaceDragStartX.current = null;
      spaceMovedRef.current = false;
      spaceAccumX.current = 0;
      if (!moved) {
        onKeyPress(key);
      }
      return;
    }

    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    if (key.lockKey) {
      onToggleLock(key.lockKey);
    } else if (key.modifier) {
      onToggleModifier(key.modifier, false);
    } else {
      onKeyPress(key);
    }
  };

  const resolvePrimaryLabel = (key: KeyDef): string => {
    if (fnActive && key.fnLabel) return key.fnLabel;
    if (key.kind === 'numpad' && !locks.num && key.numOffLabel) return key.numOffLabel;
    if (altActive && key.altGrLabel) return key.altGrLabel;
    if (key.kind === 'char') {
      const isAlpha = /^[a-zA-Z]$/.test(key.label);
      if (isAlpha) {
        return isUpperAlpha ? key.label.toUpperCase() : key.label.toLowerCase();
      }
      if (shiftActive && key.shiftLabel) return key.shiftLabel;
    }
    return key.label;
  };

  const isKeyHighlighted = (key: KeyDef): boolean => {
    if (pressedKeyIds.has(key.id)) return true;
    if (key.modifier && modifiers[key.modifier] !== 'off') return true;
    if (key.lockKey && locks[key.lockKey]) return true;
    return false;
  };

  const renderKeyButton = (key: KeyDef) => {
    const active = isKeyHighlighted(key);
    const primary = resolvePrimaryLabel(key);
    const showSecondary =
      key.kind === 'char' && key.shiftLabel && !/^[a-zA-Z]$/.test(key.label);
    const secondary = showSecondary
      ? shiftActive
        ? key.label
        : key.shiftLabel
      : fnActive
      ? undefined
      : key.fnLabel || key.altGrLabel;

    let colorClass = theme.charKey;
    if (active) {
      colorClass = theme.accentActive;
    } else if (key.id === 'Enter' || key.id === 'NumpadEnter') {
      colorClass = theme.accentKey;
    } else if (key.kind !== 'char' && key.kind !== 'space' && key.kind !== 'numpad') {
      colorClass = theme.modKey;
    }

    const modState = key.modifier ? modifiers[key.modifier] : null;
    const isLocked =
      (key.modifier && modState === 'locked') || (key.lockKey && locks[key.lockKey]);
    const isOneShot = key.modifier && modState === 'one-shot';

    return (
      <button
        key={key.id}
        type="button"
        style={{
          flex: `${key.width ?? 1} 1 0%`,
          height: `${settings.keyHeightPx}px`,
        }}
        onPointerDown={(e) => handleKeyPointerDown(key, e)}
        onPointerMove={(e) => handleKeyPointerMove(key, e)}
        onPointerUp={() => handleKeyPointerUp(key)}
        onPointerCancel={() => {
          clearLongPress();
          setPreviewKey(null);
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative flex select-none flex-col items-center justify-center rounded-md px-1 transition-transform duration-75 active:translate-y-[1px] cursor-pointer min-w-[24px] ${colorClass}`}
        aria-label={key.label}
      >
        {/* Floating keycap preview bubble on touch */}
        {previewKey?.id === key.id && key.kind === 'char' && (
          <span className="pointer-events-none absolute -top-11 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-base font-bold text-stone-900 shadow-lg dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
            {previewKey.label}
          </span>
        )}

        {/* Hardware lock LED */}
        {(key.lockKey || key.modifier) && (
          <span
            className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
              isLocked
                ? theme.ledOn
                : isOneShot
                ? 'bg-amber-300/80'
                : 'bg-current opacity-20'
            }`}
          />
        )}

        {/* Secondary top-left / top-right legend */}
        {secondary && (
          <span
            className={`pointer-events-none absolute top-0.5 left-1.5 text-[9px] leading-none font-mono ${
              active ? 'opacity-80' : theme.legendSecondary
            }`}
          >
            {secondary}
          </span>
        )}

        {/* Primary Legend */}
        <span
          className={`pointer-events-none font-mono leading-none truncate max-w-full ${
            key.id === 'Space'
              ? 'text-[10px] sm:text-[11px] opacity-75'
              : primary.length > 2
              ? 'text-[10px] sm:text-[11px] font-medium'
              : 'text-xs sm:text-sm font-medium'
          }`}
        >
          {key.id === 'Backspace' ? (
            <span className="inline-flex items-center gap-1">
              <Delete className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bksp</span>
            </span>
          ) : key.id === 'Enter' ? (
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Enter</span>
            </span>
          ) : key.id === 'ShiftLeft' || key.id === 'ShiftRight' ? (
            <span className="inline-flex items-center gap-1">
              <ArrowUp className="h-3 w-3" />
              <span>Shift</span>
            </span>
          ) : (
            primary
          )}
        </span>

        {settings.showAndroidKeyCodes && (
          <span className="pointer-events-none mt-0.5 text-[7px] font-mono opacity-50 truncate max-w-full">
            {key.androidKeyCode.replace('KEYCODE_', '')}
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className={`relative rounded-2xl border ${theme.deckBorder} ${theme.deckBg} p-2 sm:p-3 shadow-lg transition-colors select-none`}
    >
      {/* Top Toolbar: Hardware Lock LEDs, Quick Shortcuts, & Mode Toggles */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-black/15 pb-2 dark:border-white/10">
        {/* Functional Hardware LEDs & Active Sticky Chord Strip */}
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                locks.caps ? theme.ledOn : 'bg-stone-500/30'
              }`}
            />
            <span className={theme.legendSecondary}>CAPS</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                locks.num ? theme.ledOn : 'bg-stone-500/30'
              }`}
            />
            <span className={theme.legendSecondary}>NUM</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                locks.scroll ? theme.ledOn : 'bg-stone-500/30'
              }`}
            />
            <span className={theme.legendSecondary}>SCRL</span>
          </div>

          {(['ctrl', 'alt', 'shift', 'meta', 'fn'] as ModifierKey[])
            .filter((m) => modifiers[m] !== 'off')
            .map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onToggleModifier(m, false)}
                className="rounded px-1.5 py-0.5 bg-amber-500 text-zinc-950 font-semibold uppercase cursor-pointer"
                title="Tap to release modifier"
              >
                {m}
                {modifiers[m] === 'locked' ? '·Lock' : ''}
              </button>
            ))}
        </div>

        {/* Utility Drawer & Layout Toggles */}
        <div className="flex items-center gap-1 overflow-x-auto keydeck-scroll">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ showFunctionRow: !settings.showFunctionRow })
            }
            className={`flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              settings.showFunctionRow
                ? theme.accentKey
                : `${theme.modKey} opacity-85`
            }`}
            title="Toggle Esc & F1-F12 Row"
          >
            <FunctionSquare className="h-3.5 w-3.5" />
            <span>F-Row</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showNumpad: !settings.showNumpad })}
            className={`flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              settings.showNumpad ? theme.accentKey : `${theme.modKey} opacity-85`
            }`}
            title="Toggle Numeric Keypad"
          >
            <Hash className="h-3.5 w-3.5" />
            <span>Numpad</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeDrawer(drawer === 'trackpad' ? 'none' : 'trackpad')
            }
            className={`flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              drawer === 'trackpad' ? theme.accentKey : `${theme.modKey} opacity-85`
            }`}
            title="Toggle 2D Cursor Trackpad"
          >
            <Move className="h-3.5 w-3.5" />
            <span>Trackpad</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeDrawer(drawer === 'clipboard' ? 'none' : 'clipboard')
            }
            className={`flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              drawer === 'clipboard' ? theme.accentKey : `${theme.modKey} opacity-85`
            }`}
            title="Clipboard History (Win+V)"
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Clips ({clipboard.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeDrawer(drawer === 'emoji' ? 'none' : 'emoji')}
            className={`flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
              drawer === 'emoji' ? theme.accentKey : `${theme.modKey} opacity-85`
            }`}
            title="Emoji, Symbols & Kaomoji"
          >
            <Smile className="h-3.5 w-3.5" />
            <span>Symbols</span>
          </button>

          <div className="hidden sm:flex items-center gap-0.5 pl-1">
            <button
              type="button"
              onClick={() => onUpdateSettings({ handedMode: 'left' })}
              className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                settings.handedMode === 'left' ? theme.accentKey : theme.modKey
              }`}
              title="One-handed Left"
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ handedMode: 'full' })}
              className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                settings.handedMode === 'full' ? theme.accentKey : theme.modKey
              }`}
              title="Full Width"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ handedMode: 'right' })}
              className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                settings.handedMode === 'right' ? theme.accentKey : theme.modKey
              }`}
              title="One-handed Right"
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick PC Shortcuts & Macro Strip */}
      {settings.showQuickBar && (
        <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-1 keydeck-scroll">
          {macros.map((macro) => (
            <button
              key={macro.id}
              type="button"
              onClick={() => onRunMacro(macro)}
              className={`h-8 shrink-0 rounded-md px-2.5 font-mono text-[11px] font-medium whitespace-nowrap cursor-pointer ${theme.modKey}`}
              title={macro.description}
            >
              {macro.triggerLabel}
            </button>
          ))}
        </div>
      )}

      {/* Expandable Inline Drawers (Clipboard / Symbols / 2D Trackpad) */}
      {drawer === 'clipboard' && (
        <div className="mb-2.5 rounded-xl border border-black/20 bg-black/20 p-2.5 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className={`font-semibold ${theme.legendPrimary}`}>
              Clipboard History (Win+V)
            </span>
            <button
              type="button"
              onClick={() => onChangeDrawer('none')}
              className={`text-[11px] underline cursor-pointer ${theme.legendSecondary}`}
            >
              Close
            </button>
          </div>
          {clipboard.length === 0 ? (
            <p className={`py-3 text-center ${theme.legendSecondary}`}>
              Clipboard is empty. Use Ctrl+C to copy text.
            </p>
          ) : (
            <div className="grid max-h-36 grid-cols-1 sm:grid-cols-2 gap-1.5 overflow-y-auto keydeck-scroll">
              {clipboard.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onInsertText(item.text);
                    onChangeDrawer('none');
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left cursor-pointer ${theme.charKey}`}
                >
                  <span className="truncate font-mono text-[11px]">{item.text}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {drawer === 'emoji' && (
        <div className="mb-2.5 rounded-xl border border-black/20 bg-black/20 p-2.5 text-xs">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {EMOJI_SETS.map((cat, idx) => (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() => setEmojiCategory(idx)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    emojiCategory === idx ? theme.accentKey : theme.modKey
                  }`}
                >
                  {cat.category}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onChangeDrawer('none')}
              className={`text-[11px] underline cursor-pointer ${theme.legendSecondary}`}
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EMOJI_SETS[emojiCategory].items.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => onInsertText(sym)}
                className={`min-h-[38px] min-w-[38px] rounded-lg px-2.5 text-sm font-medium cursor-pointer ${theme.charKey}`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>
      )}

      {drawer === 'trackpad' && (
        <div className="mb-2.5 grid grid-cols-1 sm:grid-cols-4 gap-2 rounded-xl border border-black/20 bg-black/25 p-2.5">
          <div
            onPointerDown={(e) => {
              trackpadLast.current = { x: e.clientX, y: e.clientY };
              trackpadAccum.current = { x: 0, y: 0 };
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!trackpadLast.current) return;
              const dx = e.clientX - trackpadLast.current.x;
              const dy = e.clientY - trackpadLast.current.y;
              trackpadLast.current = { x: e.clientX, y: e.clientY };
              trackpadAccum.current.x += dx;
              trackpadAccum.current.y += dy;

              const stepX = Math.trunc(trackpadAccum.current.x / 14);
              const stepY = Math.trunc(trackpadAccum.current.y / 20);
              if (stepX !== 0 || stepY !== 0) {
                trackpadAccum.current.x -= stepX * 14;
                trackpadAccum.current.y -= stepY * 20;
                onCursorScrub(stepX, stepY);
              }
            }}
            onPointerUp={() => {
              trackpadLast.current = null;
            }}
            className={`sm:col-span-3 flex h-28 touch-none flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/25 text-center cursor-crosshair`}
          >
            <Move className={`mb-1 h-5 w-5 ${theme.legendSecondary}`} />
            <span className={`text-xs font-medium ${theme.legendPrimary}`}>
              2D Precision Cursor Trackpad
            </span>
            <span className={`text-[11px] ${theme.legendSecondary}`}>
              Drag in any direction · Arm Shift to select text
            </span>
          </div>
          <div className="flex sm:flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onToggleModifier('shift', false)}
              className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium cursor-pointer ${
                shiftActive ? theme.accentActive : theme.modKey
              }`}
            >
              {shiftActive ? 'Shift Armed (Select)' : 'Hold Shift to Select'}
            </button>
            <button
              type="button"
              onClick={() => onChangeDrawer('none')}
              className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium cursor-pointer ${theme.modKey}`}
            >
              Hide Pad
            </button>
          </div>
        </div>
      )}

      {/* Long-Press Accent / Alternate Character Popover */}
      {longPressKey && longPressKey.longPressChars && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-zinc-950/90 px-3 py-1.5 text-white">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono text-zinc-400 mr-1">
              Alternates ({longPressKey.label}):
            </span>
            {longPressKey.longPressChars.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  onInsertText(shiftActive ? ch.toUpperCase() : ch);
                  setLongPressKey(null);
                }}
                className="min-h-[36px] min-w-[36px] rounded-md bg-zinc-800 px-2 font-mono text-sm font-semibold hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
              >
                {shiftActive ? ch.toUpperCase() : ch}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setLongPressKey(null)}
            className="text-xs text-zinc-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Keycap Deck */}
      <div className={`${handedWrapperClass} overflow-x-auto keydeck-scroll`}>
        <div className="flex gap-2 min-w-[660px] lg:min-w-0">
          {/* Primary Alpha + Function Block */}
          <div className="flex flex-1 flex-col gap-1.5">
            {settings.showFunctionRow && (
              <div className="flex gap-1">
                {FUNCTION_ROW.map((key) => renderKeyButton(key))}
              </div>
            )}
            {mainRows.map((row, rIdx) => (
              <div key={rIdx} className="flex gap-1">
                {row.map((key) => renderKeyButton(key))}
              </div>
            ))}
          </div>

          {/* Right Navigation Cluster + Optional Numeric Keypad */}
          {showSideCluster && (
            <div className="flex gap-2 shrink-0">
              {(settings.formFactor === 'full-104' || settings.formFactor === 'tkl-80') && (
                <div className="flex w-[148px] flex-col justify-between gap-1.5">
                  <div className="flex flex-col gap-1.5">
                    {NAV_CLUSTER_ROWS.map((row, idx) => (
                      <div key={idx} className="flex gap-1">
                        {row.map((k) => renderKeyButton(k))}
                      </div>
                    ))}
                  </div>
                  <div className={`rounded-md border border-black/10 px-2 py-2 text-center font-mono text-[10px] ${theme.legendSecondary}`}>
                    Nav · 6-Pack
                  </div>
                </div>
              )}

              {(settings.formFactor === 'full-104' || settings.showNumpad) && (
                <div className="flex w-[196px] flex-col gap-1.5">
                  {NUMPAD_ROWS.map((row, idx) => (
                    <div key={idx} className="flex gap-1">
                      {row.map((k) => renderKeyButton(k))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
