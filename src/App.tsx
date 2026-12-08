import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { EditorState, TargetWorkspace } from './components/TargetWorkspace';
import { PcKeyboard } from './components/PcKeyboard';
import { MacrosClipboardPanel } from './components/MacrosClipboardPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { AndroidExportPanel } from './components/AndroidExportPanel';
import {
  ClipboardItem,
  KeyboardSettings,
  KeyDef,
  KeyTelemetryEvent,
  LockMap,
  MacroDef,
  ModifierKey,
  ModifierMap,
  NavSection,
  TargetAppId,
} from './types/keyboard';
import { DEFAULT_MACROS } from './data/layouts';
import { soundEngine, triggerHaptic } from './utils/soundEngine';
import { generateAndroidProjectFiles } from './data/androidProjectTemplate';
import { buildZipBlob } from './utils/zipBuilder';

const INITIAL_EDITOR_TEXT = `// KeyDeck Android PC Keyboard — Live Test Buffer
fun dispatchShortcut(meta: Int, keyCode: Int): Boolean {
    val ctrl = (meta and KeyEvent.META_CTRL_ON) != 0
    if (ctrl && keyCode == KeyEvent.KEYCODE_F) {
        return openFindOverlay()
    }
    return false
}`;

const INITIAL_SHEET_CELLS: Record<string, string> = {
  A1: 'Item',
  B1: 'Qty',
  C1: 'Price',
  D1: 'Total',
  A2: 'Switches',
  B2: '104',
  C2: '0.45',
  D2: '=B2*C2',
  A3: 'Keycaps',
  B3: '1',
  C3: '42',
  D3: '=B3*C3',
  A4: 'Subtotal',
  D4: '=SUM(D2:D3)',
};

const INITIAL_CLIPBOARD: ClipboardItem[] = [
  {
    id: 'clip-1',
    text: 'adb shell ime set com.keydeck.ime/.PcKeyboardService',
    pinned: true,
    createdAt: Date.now() - 180000,
    sourceApp: 'SSH Terminal',
  },
  {
    id: 'clip-2',
    text: 'KeyEvent.META_CTRL_ON or KeyEvent.META_SHIFT_ON',
    pinned: false,
    createdAt: Date.now() - 60000,
    sourceApp: 'Code Editor',
  },
];

const DEFAULT_SETTINGS: KeyboardSettings = {
  keymap: 'qwerty',
  formFactor: 'full-104',
  theme: 'slate-pro',
  sound: 'mx-brown',
  handedMode: 'full',
  keyHeightPx: 42,
  showFunctionRow: true,
  showNumpad: true,
  showQuickBar: true,
  showTrackpad: false,
  hapticFeedback: true,
  stickyModifiers: true,
  autoCaps: false,
  showAndroidKeyCodes: false,
};

const APP_ORDER: TargetAppId[] = ['editor', 'terminal', 'sheet', 'notes'];
const TERMINAL_COMMANDS = ['help', 'ls', 'ime status', 'whoami', 'uname -a', 'date', 'clear'];

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('workspace');
  const [uiDark, setUiDark] = useState<boolean>(() =>
    loadStored('keydeck_ui_dark_v1', false)
  );
  const [deviceFrame, setDeviceFrame] = useState<'desktop' | 'phone'>('desktop');

  const [settings, setSettings] = useState<KeyboardSettings>(() =>
    loadStored('keydeck_settings_v1', DEFAULT_SETTINGS)
  );
  const [macros, setMacros] = useState<MacroDef[]>(() =>
    loadStored('keydeck_macros_v1', DEFAULT_MACROS)
  );
  const [clipboard, setClipboard] = useState<ClipboardItem[]>(() =>
    loadStored('keydeck_clipboard_v1', INITIAL_CLIPBOARD)
  );

  // Modifiers & hardware locks
  const [modifiers, setModifiers] = useState<ModifierMap>({
    shift: 'off',
    ctrl: 'off',
    alt: 'off',
    meta: 'off',
    fn: 'off',
  });
  const [locks, setLocks] = useState<LockMap>({
    caps: false,
    num: true,
    scroll: false,
  });
  const [pressedKeyIds, setPressedKeyIds] = useState<Set<string>>(new Set());
  const [drawer, setDrawer] = useState<'none' | 'clipboard' | 'emoji' | 'trackpad'>('none');

  // Target apps state
  const [activeApp, setActiveApp] = useState<TargetAppId>('editor');
  const [editor, setEditor] = useState<EditorState>({
    text: INITIAL_EDITOR_TEXT,
    selStart: INITIAL_EDITOR_TEXT.length,
    selEnd: INITIAL_EDITOR_TEXT.length,
    insertMode: false,
  });
  const undoStackRef = useRef<EditorState[]>([]);
  const redoStackRef = useRef<EditorState[]>([]);

  const [terminalLines, setTerminalLines] = useState<string[]>([
    'KeyDeck Android Shell v1.0 (tty0)',
    "Type 'help' for available commands or test Ctrl+C / Tab / Arrows.",
  ]);
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    'ime status',
    'ls',
  ]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const [sheetCells, setSheetCells] = useState<Record<string, string>>(INITIAL_SHEET_CELLS);
  const [activeCell, setActiveCell] = useState<string>('D4');
  const [editingCell, setEditingCell] = useState<boolean>(false);

  const [notesText, setNotesText] = useState<string>(
    'Quick Android PC Keyboard checklist:\n- Hold E, A, O, or 4 for accented/currency alternates\n- Slide horizontally across Spacebar to scrub cursor\n- Tap Ctrl once (sticky) then C / V / Z / F'
  );

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('KeyEvent');
  const [altTabOpen, setAltTabOpen] = useState(false);
  const [altTabIndex, setAltTabIndex] = useState(0);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<KeyTelemetryEvent[]>([]);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', uiDark);
    localStorage.setItem('keydeck_ui_dark_v1', JSON.stringify(uiDark));
  }, [uiDark]);

  useEffect(() => {
    localStorage.setItem('keydeck_settings_v1', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('keydeck_macros_v1', JSON.stringify(macros));
  }, [macros]);

  useEffect(() => {
    localStorage.setItem('keydeck_clipboard_v1', JSON.stringify(clipboard));
  }, [clipboard]);

  const showToast = useCallback((msg: string) => {
    setStatusToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusToast(null), 2000);
  }, []);

  const pushClipboard = useCallback(
    (text: string, sourceApp: string) => {
      if (!text) return;
      setClipboard((prev) => {
        const filtered = prev.filter((item) => item.text !== text || item.pinned);
        if (prev.some((item) => item.text === text && item.pinned)) return prev;
        return [
          {
            id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            text,
            pinned: false,
            createdAt: Date.now(),
            sourceApp,
          },
          ...filtered,
        ].slice(0, 25);
      });
    },
    []
  );

  const logTelemetry = useCallback(
    (keyLabel: string, androidKeyCode: string, activeMods: ModifierMap, outcome: string) => {
      const metaState: string[] = [];
      if (activeMods.ctrl !== 'off') metaState.push('META_CTRL_ON');
      if (activeMods.shift !== 'off') metaState.push('META_SHIFT_ON');
      if (activeMods.alt !== 'off') metaState.push('META_ALT_ON');
      if (activeMods.meta !== 'off') metaState.push('META_META_ON');
      if (activeMods.fn !== 'off') metaState.push('META_FUNCTION_ON');

      const entry: KeyTelemetryEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        keyLabel,
        androidKeyCode,
        metaState,
        action: metaState.length > 0 ? 'CHORD' : 'DOWN',
        outcome,
      };
      setTelemetry((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  const commitEditorChange = useCallback((updater: (prev: EditorState) => EditorState) => {
    setEditor((prev) => {
      undoStackRef.current.push(prev);
      if (undoStackRef.current.length > 50) undoStackRef.current.shift();
      redoStackRef.current = [];
      return updater(prev);
    });
  }, []);

  const insertTextAtActiveTarget = useCallback(
    (text: string) => {
      if (activeApp === 'editor') {
        commitEditorChange((prev) => {
          const hasSelection = prev.selEnd > prev.selStart;
          let nextText: string;
          let nextCursor: number;

          if (hasSelection) {
            nextText =
              prev.text.slice(0, prev.selStart) + text + prev.text.slice(prev.selEnd);
            nextCursor = prev.selStart + text.length;
          } else if (prev.insertMode && text.length === 1 && text !== '\n') {
            const afterChar = prev.text[prev.selStart];
            const overwriteLen = afterChar && afterChar !== '\n' ? 1 : 0;
            nextText =
              prev.text.slice(0, prev.selStart) +
              text +
              prev.text.slice(prev.selStart + overwriteLen);
            nextCursor = prev.selStart + text.length;
          } else {
            nextText =
              prev.text.slice(0, prev.selStart) + text + prev.text.slice(prev.selStart);
            nextCursor = prev.selStart + text.length;
          }
          return {
            ...prev,
            text: nextText,
            selStart: nextCursor,
            selEnd: nextCursor,
          };
        });
      } else if (activeApp === 'terminal') {
        setTerminalInput((prev) => prev + text);
      } else if (activeApp === 'sheet') {
        setEditingCell(true);
        setSheetCells((prev) => ({
          ...prev,
          [activeCell]: (prev[activeCell] ?? '') + text,
        }));
      } else {
        setNotesText((prev) => prev + text);
      }
    },
    [activeApp, activeCell, commitEditorChange]
  );

  const handleFindNext = useCallback(() => {
    if (!findQuery) return;
    const lower = editor.text.toLowerCase();
    const q = findQuery.toLowerCase();
    let idx = lower.indexOf(q, editor.selEnd);
    if (idx === -1) idx = lower.indexOf(q, 0);
    if (idx !== -1) {
      setEditor((prev) => ({ ...prev, selStart: idx, selEnd: idx + findQuery.length }));
    } else {
      showToast('No matches found');
    }
  }, [editor.selEnd, editor.text, findQuery, showToast]);

  const executeTerminalCommand = useCallback(
    (rawCmd: string) => {
      const cmd = rawCmd.trim();
      const promptLine = `$ ${rawCmd}`;
      if (!cmd) {
        setTerminalLines((prev) => [...prev, promptLine]);
        return;
      }
      setTerminalHistory((prev) => [cmd, ...prev.slice(0, 29)]);
      setHistoryIdx(-1);

      let output: string[] = [];
      if (cmd === 'clear') {
        setTerminalLines([]);
        setTerminalInput('');
        return;
      } else if (cmd === 'help') {
        output = [
          'Available commands: help, ls, ime status, whoami, uname -a, date, echo <text>, clear',
          'Shortcuts: Tab (autocomplete), Up/Down (history), Ctrl+C (interrupt), Ctrl+L (clear)',
        ];
      } else if (cmd === 'ls') {
        output = ['AndroidManifest.xml  PcKeyboardService.kt  PcKeyDispatcher.kt  method.xml'];
      } else if (cmd === 'ime status') {
        output = [
          `IME: com.keydeck.ime/.PcKeyboardService [ACTIVE]`,
          `Layout: ${settings.keymap.toUpperCase()} (${settings.formFactor}) · NumLock=${locks.num} Caps=${locks.caps}`,
        ];
      } else if (cmd === 'whoami') {
        output = ['android-shell-user'];
      } else if (cmd === 'uname -a') {
        output = ['Linux localhost 6.1.75-android15-aarch64 #1 SMP PREEMPT arm64'];
      } else if (cmd === 'date') {
        output = [new Date().toString()];
      } else if (cmd.startsWith('echo ')) {
        output = [cmd.slice(5)];
      } else {
        output = [`err: command not found: ${cmd} (try 'help')`];
      }

      setTerminalLines((prev) => [...prev, promptLine, ...output]);
      setTerminalInput('');
    },
    [locks.caps, locks.num, settings.formFactor, settings.keymap]
  );

  const moveSheetCell = useCallback(
    (dCol: number, dRow: number) => {
      const cols = ['A', 'B', 'C', 'D'];
      const colIdx = cols.indexOf(activeCell[0]);
      const rowNum = Number(activeCell[1]);
      const nextCol = Math.max(0, Math.min(3, colIdx + dCol));
      const nextRow = Math.max(1, Math.min(5, rowNum + dRow));
      setEditingCell(false);
      setActiveCell(`${cols[nextCol]}${nextRow}`);
    },
    [activeCell]
  );

  const moveEditorCursor = useCallback(
    (dx: number, dy: number, extendSelection: boolean, wordJump = false) => {
      setEditor((prev) => {
        const text = prev.text;
        let pos = extendSelection ? prev.selEnd : dx < 0 || dy < 0 ? prev.selStart : prev.selEnd;

        if (dx !== 0) {
          if (wordJump) {
            if (dx > 0) {
              const rest = text.slice(pos);
              const match = rest.match(/^\s*\S+/);
              pos = Math.min(text.length, pos + (match ? match[0].length : 1));
            } else {
              const before = text.slice(0, pos);
              const match = before.match(/\S+\s*$/);
              pos = Math.max(0, pos - (match ? match[0].length : 1));
            }
          } else {
            pos = Math.max(0, Math.min(text.length, pos + dx));
          }
        }

        if (dy !== 0) {
          const lines = text.split('\n');
          let running = 0;
          let curLine = 0;
          let curCol = 0;
          for (let i = 0; i < lines.length; i++) {
            const len = lines[i].length;
            if (pos <= running + len) {
              curLine = i;
              curCol = pos - running;
              break;
            }
            running += len + 1;
          }
          const targetLine = Math.max(0, Math.min(lines.length - 1, curLine + dy));
          let newPos = 0;
          for (let i = 0; i < targetLine; i++) {
            newPos += lines[i].length + 1;
          }
          newPos += Math.min(curCol, lines[targetLine].length);
          pos = newPos;
        }

        if (extendSelection) {
          return { ...prev, selEnd: pos };
        }
        return { ...prev, selStart: pos, selEnd: pos };
      });
    },
    []
  );

  const consumeOneShots = useCallback(() => {
    setModifiers((prev) => ({
      shift: prev.shift === 'one-shot' ? 'off' : prev.shift,
      ctrl: prev.ctrl === 'one-shot' ? 'off' : prev.ctrl,
      alt: prev.alt === 'one-shot' ? 'off' : prev.alt,
      meta: prev.meta === 'one-shot' ? 'off' : prev.meta,
      fn: prev.fn === 'one-shot' ? 'off' : prev.fn,
    }));
  }, []);

  const flashKey = useCallback((keyId: string) => {
    setPressedKeyIds((prev) => new Set(prev).add(keyId));
    window.setTimeout(() => {
      setPressedKeyIds((prev) => {
        const next = new Set(prev);
        next.delete(keyId);
        return next;
      });
    }, 140);
  }, []);

  const handleToggleModifier = useCallback(
    (mod: ModifierKey, forceLock = false) => {
      soundEngine.playKeyPress(settings.sound, false);
      triggerHaptic(settings.hapticFeedback, 8);
      setModifiers((prev) => {
        const cur = prev[mod];
        let next: ModifierMap[ModifierKey];
        if (!settings.stickyModifiers && !forceLock) {
          next = cur === 'off' ? 'locked' : 'off';
        } else if (cur === 'off') {
          next = forceLock ? 'locked' : 'one-shot';
        } else if (cur === 'one-shot') {
          next = 'locked';
        } else {
          next = 'off';
        }
        return { ...prev, [mod]: next };
      });
    },
    [settings.hapticFeedback, settings.sound, settings.stickyModifiers]
  );

  const handleToggleLock = useCallback(
    (lockKey: keyof LockMap) => {
      soundEngine.playKeyPress(settings.sound, false);
      triggerHaptic(settings.hapticFeedback, 10);
      setLocks((prev) => {
        const nextVal = !prev[lockKey];
        showToast(`${lockKey.toUpperCase()} Lock ${nextVal ? 'ON' : 'OFF'}`);
        return { ...prev, [lockKey]: nextVal };
      });
    },
    [settings.hapticFeedback, settings.sound, showToast]
  );

  const handleKeyPress = useCallback(
    (key: KeyDef, overrideMods?: ModifierMap) => {
      const mods = overrideMods ?? modifiers;
      const isBig = key.id === 'Space' || key.id === 'Enter' || key.id === 'Backspace';
      soundEngine.playKeyPress(settings.sound, isBig);
      triggerHaptic(settings.hapticFeedback, isBig ? 14 : 10);
      flashKey(key.id);

      const ctrl = mods.ctrl !== 'off';
      const shift = mods.shift !== 'off';
      const alt = mods.alt !== 'off';
      const meta = mods.meta !== 'off';
      const fn = mods.fn !== 'off';

      // Fn media / hardware layer
      if (fn && key.fnLabel && key.kind === 'function') {
        showToast(`Fn · ${key.fnLabel}`);
        logTelemetry(key.fnLabel, key.androidKeyCode, mods, `Media/Hardware: ${key.fnLabel}`);
        consumeOneShots();
        return;
      }

      // Numpad when NumLock is OFF -> navigation actions
      if (key.kind === 'numpad' && !locks.num && key.numOffLabel) {
        const mapOff: Record<string, string> = {
          Home: 'Home',
          '↑': 'ArrowUp',
          PgUp: 'PageUp',
          '←': 'ArrowLeft',
          '→': 'ArrowRight',
          End: 'End',
          '↓': 'ArrowDown',
          PgDn: 'PageDown',
          Ins: 'Insert',
          Del: 'Delete',
        };
        const mappedId = mapOff[key.numOffLabel];
        if (mappedId) {
          handleKeyPress(
            { id: mappedId, label: key.numOffLabel, androidKeyCode: key.androidKeyCode, kind: 'nav' },
            mods
          );
          return;
        }
      }

      // Alt+Tab App Switcher
      if (alt && key.id === 'Tab') {
        setAltTabOpen(true);
        setAltTabIndex((prev) => {
          const next = (prev + 1) % APP_ORDER.length;
          setActiveApp(APP_ORDER[next]);
          return next;
        });
        logTelemetry('Alt+Tab', 'KEYCODE_TAB', mods, 'Switched target app');
        consumeOneShots();
        return;
      }

      // Win+V or Ctrl+Shift+V -> Clipboard History
      if ((meta && key.label.toLowerCase() === 'v') || (ctrl && shift && key.label.toLowerCase() === 'v')) {
        setDrawer((prev) => (prev === 'clipboard' ? 'none' : 'clipboard'));
        logTelemetry('Win+V', key.androidKeyCode, mods, 'Toggled clipboard history');
        consumeOneShots();
        return;
      }

      // Ctrl Shortcuts
      if (ctrl) {
        const ch = key.label.toLowerCase();
        if (ch === 'c') {
          if (activeApp === 'terminal') {
            setTerminalLines((prev) => [...prev, `$ ${terminalInput}^C`]);
            setTerminalInput('');
            showToast('Terminal interrupt (^C)');
          } else if (activeApp === 'editor') {
            const selected =
              editor.selEnd > editor.selStart
                ? editor.text.slice(editor.selStart, editor.selEnd)
                : editor.text.split('\n')[
                    editor.text.slice(0, editor.selStart).split('\n').length - 1
                  ] || '';
            if (selected) {
              pushClipboard(selected, 'Code Editor');
              navigator.clipboard?.writeText(selected).catch(() => undefined);
              showToast(`Copied ${selected.length} chars`);
            }
          } else if (activeApp === 'notes' && notesText) {
            pushClipboard(notesText, 'Notes');
            showToast('Copied note to Clipboard History');
          }
          logTelemetry('Ctrl+C', 'KEYCODE_C', mods, 'Copy / Interrupt');
          consumeOneShots();
          return;
        }

        if (ch === 'x' && activeApp === 'editor') {
          if (editor.selEnd > editor.selStart) {
            const cutText = editor.text.slice(editor.selStart, editor.selEnd);
            pushClipboard(cutText, 'Code Editor');
            commitEditorChange((prev) => ({
              ...prev,
              text: prev.text.slice(0, prev.selStart) + prev.text.slice(prev.selEnd),
              selEnd: prev.selStart,
            }));
            showToast(`Cut ${cutText.length} chars`);
          }
          logTelemetry('Ctrl+X', 'KEYCODE_X', mods, 'Cut selection');
          consumeOneShots();
          return;
        }

        if (ch === 'v') {
          const latest = clipboard[0]?.text;
          if (latest) {
            insertTextAtActiveTarget(latest);
            showToast('Pasted from clipboard');
          }
          logTelemetry('Ctrl+V', 'KEYCODE_V', mods, 'Paste latest');
          consumeOneShots();
          return;
        }

        if (ch === 'a' && activeApp === 'editor') {
          setEditor((prev) => ({ ...prev, selStart: 0, selEnd: prev.text.length }));
          showToast('Selected all');
          logTelemetry('Ctrl+A', 'KEYCODE_A', mods, 'Select All');
          consumeOneShots();
          return;
        }

        if (ch === 'z' && activeApp === 'editor') {
          if (shift) {
            const redo = redoStackRef.current.pop();
            if (redo) {
              undoStackRef.current.push(editor);
              setEditor(redo);
              showToast('Redo');
            }
          } else {
            const prevState = undoStackRef.current.pop();
            if (prevState) {
              redoStackRef.current.push(editor);
              setEditor(prevState);
              showToast('Undo');
            }
          }
          logTelemetry(shift ? 'Ctrl+Shift+Z' : 'Ctrl+Z', 'KEYCODE_Z', mods, shift ? 'Redo' : 'Undo');
          consumeOneShots();
          return;
        }

        if (ch === 'y' && activeApp === 'editor') {
          const redo = redoStackRef.current.pop();
          if (redo) {
            undoStackRef.current.push(editor);
            setEditor(redo);
            showToast('Redo');
          }
          logTelemetry('Ctrl+Y', 'KEYCODE_Y', mods, 'Redo');
          consumeOneShots();
          return;
        }

        if (ch === 'f') {
          setActiveApp('editor');
          setFindOpen(true);
          logTelemetry('Ctrl+F', 'KEYCODE_F', mods, 'Opened Find bar');
          consumeOneShots();
          return;
        }

        if (ch === 's') {
          showToast('Saved workspace snapshot');
          logTelemetry('Ctrl+S', 'KEYCODE_S', mods, 'Saved snapshot');
          consumeOneShots();
          return;
        }

        if (ch === 'l' && activeApp === 'terminal') {
          setTerminalLines([]);
          logTelemetry('Ctrl+L', 'KEYCODE_L', mods, 'Cleared terminal');
          consumeOneShots();
          return;
        }

        if (key.label === '/' && activeApp === 'editor') {
          commitEditorChange((prev) => {
            const lines = prev.text.split('\n');
            const lineIdx = prev.text.slice(0, prev.selStart).split('\n').length - 1;
            const line = lines[lineIdx] ?? '';
            lines[lineIdx] = line.trimStart().startsWith('// ')
              ? line.replace('// ', '')
              : `// ${line}`;
            return { ...prev, text: lines.join('\n') };
          });
          logTelemetry('Ctrl+/', 'KEYCODE_SLASH', mods, 'Toggled line comment');
          consumeOneShots();
          return;
        }
      }

      // Function & System Keys
      if (key.id === 'Escape') {
        setFindOpen(false);
        setAltTabOpen(false);
        setDrawer('none');
        setEditingCell(false);
        logTelemetry('Esc', 'KEYCODE_ESCAPE', mods, 'Dismissed overlays');
        consumeOneShots();
        return;
      }
      if (key.id === 'F1') {
        showToast('Shortcuts: Ctrl+C/V/Z/F · Alt+Tab · Win+V');
        logTelemetry('F1', 'KEYCODE_F1', mods, 'Displayed shortcut hint');
        return;
      }
      if (key.id === 'F2') {
        if (activeApp === 'sheet') {
          setEditingCell((prev) => !prev);
        } else {
          const ts = new Date().toISOString().slice(0, 19).replace('T', ' ');
          insertTextAtActiveTarget(ts);
        }
        logTelemetry('F2', 'KEYCODE_F2', mods, activeApp === 'sheet' ? 'Edit cell' : 'Inserted timestamp');
        return;
      }
      if (key.id === 'F3') {
        setFindOpen(true);
        handleFindNext();
        logTelemetry('F3', 'KEYCODE_F3', mods, 'Find next');
        return;
      }
      if (key.id === 'F12') {
        setActiveSection('macros');
        logTelemetry('F12', 'KEYCODE_F12', mods, 'Opened KeyEvent Inspector');
        return;
      }
      if (key.id === 'PrintScreen') {
        const snapshot =
          activeApp === 'editor'
            ? editor.text
            : activeApp === 'terminal'
            ? terminalLines.join('\n')
            : notesText;
        pushClipboard(snapshot.slice(0, 180), 'Screen Capture');
        showToast('Captured screen text to Clipboard');
        logTelemetry('PrtSc', 'KEYCODE_SYSRQ', mods, 'Captured text snapshot');
        return;
      }
      if (key.id === 'Insert') {
        setEditor((prev) => {
          const nextMode = !prev.insertMode;
          showToast(nextMode ? 'Overwrite Mode (OVR)' : 'Insert Mode (INS)');
          return { ...prev, insertMode: nextMode };
        });
        logTelemetry('Ins', 'KEYCODE_INSERT', mods, 'Toggled Insert/Overwrite');
        return;
      }

      // Navigation & Editing Keys
      if (key.id === 'ArrowLeft') {
        if (activeApp === 'editor') moveEditorCursor(-1, 0, shift, ctrl);
        else if (activeApp === 'sheet' && !editingCell) moveSheetCell(-1, 0);
        logTelemetry('←', 'KEYCODE_DPAD_LEFT', mods, 'Cursor left');
        return;
      }
      if (key.id === 'ArrowRight') {
        if (activeApp === 'editor') moveEditorCursor(1, 0, shift, ctrl);
        else if (activeApp === 'sheet' && !editingCell) moveSheetCell(1, 0);
        logTelemetry('→', 'KEYCODE_DPAD_RIGHT', mods, 'Cursor right');
        return;
      }
      if (key.id === 'ArrowUp') {
        if (activeApp === 'editor') moveEditorCursor(0, -1, shift);
        else if (activeApp === 'terminal' && terminalHistory.length > 0) {
          const nextIdx = Math.min(terminalHistory.length - 1, historyIdx + 1);
          setHistoryIdx(nextIdx);
          setTerminalInput(terminalHistory[nextIdx]);
        } else if (activeApp === 'sheet' && !editingCell) moveSheetCell(0, -1);
        logTelemetry('↑', 'KEYCODE_DPAD_UP', mods, 'Cursor up / History');
        return;
      }
      if (key.id === 'ArrowDown') {
        if (activeApp === 'editor') moveEditorCursor(0, 1, shift);
        else if (activeApp === 'terminal') {
          const nextIdx = historyIdx - 1;
          setHistoryIdx(nextIdx);
          setTerminalInput(nextIdx >= 0 ? terminalHistory[nextIdx] : '');
        } else if (activeApp === 'sheet' && !editingCell) moveSheetCell(0, 1);
        logTelemetry('↓', 'KEYCODE_DPAD_DOWN', mods, 'Cursor down');
        return;
      }
      if (key.id === 'PageUp') {
        if (activeApp === 'editor') moveEditorCursor(0, -6, shift);
        logTelemetry('PgUp', 'KEYCODE_PAGE_UP', mods, 'Page up');
        return;
      }
      if (key.id === 'PageDown') {
        if (activeApp === 'editor') moveEditorCursor(0, 6, shift);
        logTelemetry('PgDn', 'KEYCODE_PAGE_DOWN', mods, 'Page down');
        return;
      }
      if (key.id === 'Home') {
        if (activeApp === 'editor') {
          setEditor((prev) => {
            const pos = ctrl
              ? 0
              : prev.text.lastIndexOf('\n', prev.selStart - 1) + 1;
            return shift
              ? { ...prev, selEnd: prev.selStart, selStart: pos }
              : { ...prev, selStart: pos, selEnd: pos };
          });
        }
        logTelemetry('Home', 'KEYCODE_MOVE_HOME', mods, 'Line start');
        return;
      }
      if (key.id === 'End') {
        if (activeApp === 'editor') {
          setEditor((prev) => {
            const nextNl = prev.text.indexOf('\n', prev.selEnd);
            const pos = ctrl
              ? prev.text.length
              : nextNl === -1
              ? prev.text.length
              : nextNl;
            return shift
              ? { ...prev, selEnd: pos }
              : { ...prev, selStart: pos, selEnd: pos };
          });
        }
        logTelemetry('End', 'KEYCODE_MOVE_END', mods, 'Line end');
        return;
      }

      if (key.id === 'Backspace') {
        if (activeApp === 'editor') {
          commitEditorChange((prev) => {
            if (prev.selEnd > prev.selStart) {
              return {
                ...prev,
                text: prev.text.slice(0, prev.selStart) + prev.text.slice(prev.selEnd),
                selEnd: prev.selStart,
              };
            }
            if (prev.selStart === 0) return prev;
            const nextPos = prev.selStart - 1;
            return {
              ...prev,
              text: prev.text.slice(0, nextPos) + prev.text.slice(prev.selStart),
              selStart: nextPos,
              selEnd: nextPos,
            };
          });
        } else if (activeApp === 'terminal') {
          setTerminalInput((prev) => prev.slice(0, -1));
        } else if (activeApp === 'sheet') {
          setSheetCells((prev) => ({
            ...prev,
            [activeCell]: (prev[activeCell] ?? '').slice(0, -1),
          }));
        } else {
          setNotesText((prev) => prev.slice(0, -1));
        }
        logTelemetry('Bksp', 'KEYCODE_DEL', mods, 'Backward delete');
        consumeOneShots();
        return;
      }

      if (key.id === 'Delete') {
        if (activeApp === 'editor') {
          commitEditorChange((prev) => {
            if (prev.selEnd > prev.selStart) {
              return {
                ...prev,
                text: prev.text.slice(0, prev.selStart) + prev.text.slice(prev.selEnd),
                selEnd: prev.selStart,
              };
            }
            if (prev.selStart >= prev.text.length) return prev;
            return {
              ...prev,
              text: prev.text.slice(0, prev.selStart) + prev.text.slice(prev.selStart + 1),
            };
          });
        } else if (activeApp === 'sheet') {
          setSheetCells((prev) => ({ ...prev, [activeCell]: '' }));
        }
        logTelemetry('Del', 'KEYCODE_FORWARD_DEL', mods, 'Forward delete');
        consumeOneShots();
        return;
      }

      if (key.id === 'Tab') {
        if (activeApp === 'terminal') {
          const match = TERMINAL_COMMANDS.find((c) => c.startsWith(terminalInput.trim()));
          if (match) setTerminalInput(match);
        } else if (activeApp === 'sheet') {
          moveSheetCell(shift ? -1 : 1, 0);
        } else if (activeApp === 'editor' && shift) {
          commitEditorChange((prev) => {
            const lineStart = prev.text.lastIndexOf('\n', prev.selStart - 1) + 1;
            if (prev.text.slice(lineStart, lineStart + 2) === '  ') {
              return {
                ...prev,
                text: prev.text.slice(0, lineStart) + prev.text.slice(lineStart + 2),
                selStart: Math.max(lineStart, prev.selStart - 2),
                selEnd: Math.max(lineStart, prev.selEnd - 2),
              };
            }
            return prev;
          });
        } else {
          insertTextAtActiveTarget('  ');
        }
        logTelemetry('Tab', 'KEYCODE_TAB', mods, 'Indent / Autocomplete');
        consumeOneShots();
        return;
      }

      if (key.id === 'Enter' || key.id === 'NumpadEnter') {
        if (activeApp === 'terminal') {
          executeTerminalCommand(terminalInput);
        } else if (activeApp === 'sheet') {
          moveSheetCell(0, 1);
        } else {
          insertTextAtActiveTarget('\n');
        }
        logTelemetry('Enter', key.androidKeyCode, mods, 'Newline / Submit');
        consumeOneShots();
        return;
      }

      if (key.id === 'Space') {
        insertTextAtActiveTarget(' ');
        logTelemetry('Space', 'KEYCODE_SPACE', mods, 'Space');
        consumeOneShots();
        return;
      }

      // Character or Numpad value output
      let outChar = key.label;
      if (key.kind === 'numpad') {
        outChar = key.label;
      } else if (alt && key.altGrLabel) {
        outChar = key.altGrLabel;
      } else if (/^[a-zA-Z]$/.test(key.label)) {
        const upper = shift !== locks.caps;
        outChar = upper ? key.label.toUpperCase() : key.label.toLowerCase();
      } else if (shift && key.shiftLabel) {
        outChar = key.shiftLabel;
      }

      insertTextAtActiveTarget(outChar);
      logTelemetry(outChar, key.androidKeyCode, mods, `Typed "${outChar}"`);
      consumeOneShots();
    },
    [
      activeApp,
      activeCell,
      clipboard,
      commitEditorChange,
      consumeOneShots,
      editingCell,
      editor,
      executeTerminalCommand,
      flashKey,
      handleFindNext,
      historyIdx,
      insertTextAtActiveTarget,
      locks.caps,
      locks.num,
      logTelemetry,
      modifiers,
      moveEditorCursor,
      moveSheetCell,
      notesText,
      pushClipboard,
      settings.hapticFeedback,
      settings.sound,
      showToast,
      terminalHistory,
      terminalInput,
      terminalLines,
    ]
  );

  const handleRunMacro = useCallback(
    (macro: MacroDef) => {
      for (const step of macro.steps) {
        if (step.type === 'text') {
          insertTextAtActiveTarget(step.value);
          logTelemetry(macro.triggerLabel, 'MACRO_TEXT', modifiers, `Inserted "${step.value}"`);
        } else if (step.type === 'key') {
          handleKeyPress({
            id: step.value,
            label: step.value,
            androidKeyCode: `KEYCODE_${step.value.toUpperCase()}`,
            kind: 'nav',
          });
        } else if (step.type === 'chord') {
          const chordMods: ModifierMap = {
            shift: step.modifiers?.includes('shift') ? 'one-shot' : 'off',
            ctrl: step.modifiers?.includes('ctrl') ? 'one-shot' : 'off',
            alt: step.modifiers?.includes('alt') ? 'one-shot' : 'off',
            meta: step.modifiers?.includes('meta') ? 'one-shot' : 'off',
            fn: 'off',
          };
          handleKeyPress(
            {
              id: `Macro_${step.value}`,
              label: step.value,
              androidKeyCode: `KEYCODE_${step.value.toUpperCase()}`,
              kind: 'char',
            },
            chordMods
          );
        }
      }
      soundEngine.playKeyPress(settings.sound, false);
      triggerHaptic(settings.hapticFeedback, 12);
    },
    [
      handleKeyPress,
      insertTextAtActiveTarget,
      logTelemetry,
      modifiers,
      settings.hapticFeedback,
      settings.sound,
    ]
  );

  // Sync physical keyboard visual feedback + special keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT');

      flashKey(e.code);

      if (e.key === 'CapsLock') {
        setLocks((prev) => ({ ...prev, caps: e.getModifierState('CapsLock') }));
      }
      if (e.key === 'NumLock') {
        setLocks((prev) => ({ ...prev, num: e.getModifierState('NumLock') }));
      }

      if (isTextInput && e.key === 'Enter' && activeApp === 'terminal') {
        e.preventDefault();
        executeTerminalCommand(terminalInput);
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setActiveApp('editor');
        setFindOpen(true);
        return;
      }

      if (!isTextInput && activeSection === 'workspace') {
        if (e.key === 'Tab' || e.key.startsWith('F') || e.key === 'Insert') {
          e.preventDefault();
          handleKeyPress({
            id: e.code || e.key,
            label: e.key,
            androidKeyCode: `KEYCODE_${e.key.toUpperCase()}`,
            kind: e.key.startsWith('F') ? 'function' : 'nav',
          });
        }
      }
    };

    const onKeyUp = () => {
      if (altTabOpen) {
        setAltTabOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeApp, activeSection, altTabOpen, executeTerminalCommand, flashKey, handleKeyPress, terminalInput]);

  const handleDownloadAndroidZip = useCallback(() => {
    const files = generateAndroidProjectFiles(settings, macros);
    const blob = buildZipBlob(files.map((f) => ({ path: f.path, content: f.content })));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'KeyDeck-Android-IME.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded KeyDeck-Android-IME.zip');
  }, [macros, settings, showToast]);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 dark:bg-zinc-950 dark:text-zinc-100">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onExportProject={handleDownloadAndroidZip}
      />

      <main className="mx-auto max-w-[1440px] px-3 sm:px-6 py-4 sm:py-6">
        {activeSection === 'workspace' && (
          <div className="space-y-4">
            {/* Editorial Section Header */}
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-zinc-100 text-balance">
                  Android PC Keyboard Workspace
                </h1>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-400">
                  Test sticky Ctrl/Alt/Super chords, F1–F12, Numpad, Spacebar cursor slide, and multi-slot clipboard history.
                </p>
              </div>
              <div className="text-xs text-stone-500 dark:text-zinc-400 font-mono">
                <span>{settings.keymap.toUpperCase()}</span>
                <span aria-hidden="true"> · </span>
                <span>{settings.formFactor}</span>
                <span aria-hidden="true"> · </span>
                <span>{settings.sound}</span>
              </div>
            </div>

            <TargetWorkspace
              activeApp={activeApp}
              onChangeApp={(app) => {
                setActiveApp(app);
                setAltTabOpen(false);
              }}
              editor={editor}
              onUpdateEditor={setEditor}
              terminalLines={terminalLines}
              terminalInput={terminalInput}
              onTerminalInputChange={setTerminalInput}
              sheetCells={sheetCells}
              activeCell={activeCell}
              editingCell={editingCell}
              onSelectCell={(id, startEdit) => {
                setActiveCell(id);
                setEditingCell(Boolean(startEdit));
              }}
              onChangeCellValue={(id, val) =>
                setSheetCells((prev) => ({ ...prev, [id]: val }))
              }
              notesText={notesText}
              onNotesChange={setNotesText}
              findOpen={findOpen}
              onCloseFind={() => setFindOpen(false)}
              findQuery={findQuery}
              onFindQueryChange={setFindQuery}
              onFindNext={handleFindNext}
              altTabOpen={altTabOpen}
              altTabIndex={altTabIndex}
              statusToast={statusToast}
              uiDark={uiDark}
              onToggleUiDark={() => setUiDark((d) => !d)}
              deviceFrame={deviceFrame}
              onToggleDeviceFrame={() =>
                setDeviceFrame((f) => (f === 'desktop' ? 'phone' : 'desktop'))
              }
              onResetWorkspace={() => {
                setEditor({
                  text: INITIAL_EDITOR_TEXT,
                  selStart: INITIAL_EDITOR_TEXT.length,
                  selEnd: INITIAL_EDITOR_TEXT.length,
                  insertMode: false,
                });
                setSheetCells(INITIAL_SHEET_CELLS);
                setTerminalLines([
                  'KeyDeck Android Shell v1.0 (tty0)',
                  "Type 'help' for available commands or test Ctrl+C / Tab / Arrows.",
                ]);
                showToast('Workspace reset');
              }}
            />

            <PcKeyboard
              settings={settings}
              onUpdateSettings={(patch) =>
                setSettings((prev) => ({ ...prev, ...patch }))
              }
              modifiers={modifiers}
              locks={locks}
              pressedKeyIds={pressedKeyIds}
              onKeyPress={handleKeyPress}
              onToggleModifier={handleToggleModifier}
              onToggleLock={handleToggleLock}
              onCursorScrub={(dx, dy) => {
                if (activeApp === 'editor') {
                  moveEditorCursor(dx, dy, modifiers.shift !== 'off', false);
                } else if (activeApp === 'sheet' && !editingCell) {
                  moveSheetCell(dx > 0 ? 1 : dx < 0 ? -1 : 0, dy > 0 ? 1 : dy < 0 ? -1 : 0);
                }
              }}
              onInsertText={(txt) => {
                insertTextAtActiveTarget(txt);
                soundEngine.playKeyPress(settings.sound, false);
                triggerHaptic(settings.hapticFeedback, 8);
              }}
              onRunMacro={handleRunMacro}
              macros={macros}
              clipboard={clipboard}
              drawer={drawer}
              onChangeDrawer={setDrawer}
            />
          </div>
        )}

        {activeSection === 'macros' && (
          <MacrosClipboardPanel
            clipboard={clipboard}
            onTogglePinClip={(id) =>
              setClipboard((prev) =>
                prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
              )
            }
            onDeleteClip={(id) =>
              setClipboard((prev) => prev.filter((c) => c.id !== id))
            }
            onClearUnpinnedClips={() =>
              setClipboard((prev) => prev.filter((c) => c.pinned))
            }
            onPasteClip={(text) => {
              insertTextAtActiveTarget(text);
              setActiveSection('workspace');
              showToast('Pasted clipboard item');
            }}
            macros={macros}
            onRunMacro={(m) => {
              handleRunMacro(m);
              setActiveSection('workspace');
            }}
            onAddMacro={(m) => setMacros((prev) => [...prev, m])}
            onDeleteMacro={(id) =>
              setMacros((prev) => prev.filter((m) => m.id !== id))
            }
            telemetry={telemetry}
            onClearTelemetry={() => setTelemetry([])}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsPanel
            settings={settings}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            uiDark={uiDark}
            onToggleUiDark={() => setUiDark((d) => !d)}
          />
        )}

        {activeSection === 'export' && (
          <AndroidExportPanel
            settings={settings}
            macros={macros}
            onDownloadZip={handleDownloadAndroidZip}
          />
        )}
      </main>
    </div>
  );
}
