import { Volume2 } from 'lucide-react';
import {
  FormFactor,
  KeyboardSettings,
  KeyboardThemeId,
  KeymapVariant,
  SoundProfile,
} from '../types/keyboard';
import { KEYBOARD_THEMES } from '../data/layouts';
import { soundEngine } from '../utils/soundEngine';

interface SettingsPanelProps {
  settings: KeyboardSettings;
  onUpdateSettings: (patch: Partial<KeyboardSettings>) => void;
  uiDark: boolean;
  onToggleUiDark: () => void;
}

const KEYMAPS: { id: KeymapVariant; label: string; detail: string }[] = [
  { id: 'qwerty', label: 'QWERTY (US PC)', detail: 'Standard 104-key ANSI PC layout' },
  { id: 'dvorak', label: 'Dvorak', detail: 'High-efficiency home-row vowel placement' },
  { id: 'colemak', label: 'Colemak', detail: 'Modern ergonomic layout preserving Ctrl+Z/X/C/V' },
  { id: 'azerty', label: 'AZERTY', detail: 'European continental alpha arrangement' },
];

const FORM_FACTORS: { id: FormFactor; label: string; detail: string }[] = [
  { id: 'full-104', label: 'Full 104-Key', detail: 'Alphas + F-Row + 6-Pack Nav + Numpad' },
  { id: 'tkl-80', label: 'Tenkeyless (80%)', detail: 'Alphas + F-Row + 6-Pack Nav + Arrows' },
  { id: 'compact-75', label: 'Compact (75%)', detail: 'Streamlined mobile-friendly footprint' },
];

const SOUNDS: { id: SoundProfile; label: string }[] = [
  { id: 'silent', label: 'Silent (Off)' },
  { id: 'mx-blue', label: 'Clicky Switch (Blue)' },
  { id: 'mx-brown', label: 'Tactile Bump (Brown)' },
  { id: 'mx-red', label: 'Linear Smooth (Red)' },
  { id: 'topre-thock', label: 'Deep Dome Thock' },
];

export function SettingsPanel({
  settings,
  onUpdateSettings,
  uiDark,
  onToggleUiDark,
}: SettingsPanelProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Layout & Form Factor */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 space-y-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
            Layout & Form Factor
          </h2>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Switch between physical PC keymaps and Android screen footprints.
          </p>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Alpha Keymap
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KEYMAPS.map((km) => {
              const active = settings.keymap === km.id;
              return (
                <button
                  key={km.id}
                  type="button"
                  onClick={() => onUpdateSettings({ keymap: km.id })}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/20'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                    {km.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                    {km.detail}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Keyboard Footprint
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {FORM_FACTORS.map((ff) => {
              const active = settings.formFactor === ff.id;
              return (
                <button
                  key={ff.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      formFactor: ff.id,
                      showNumpad: ff.id === 'full-104',
                    })
                  }
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/20'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                    {ff.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                    {ff.detail}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-stone-700 dark:text-zinc-300">
              Keycap Row Height
            </span>
            <span className="font-mono tabular-nums text-stone-500 dark:text-zinc-400">
              {settings.keyHeightPx}px
            </span>
          </div>
          <input
            type="range"
            min={36}
            max={56}
            step={2}
            value={settings.keyHeightPx}
            onChange={(e) => onUpdateSettings({ keyHeightPx: Number(e.target.value) })}
            className="w-full accent-amber-600 cursor-pointer"
          />
        </div>
      </section>

      {/* Hardware Themes, Acoustics & IME Behavior */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 space-y-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Chassis Theme & Switch Feel
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Customize keycap finishes, Web Audio switch acoustics, and modifier behavior.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleUiDark}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {uiDark ? 'Light App UI' : 'Dark App UI'}
          </button>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            Keyboard Deck Finish
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(KEYBOARD_THEMES) as KeyboardThemeId[]).map((tid) => {
              const t = KEYBOARD_THEMES[tid];
              const active = settings.theme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: tid })}
                  className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/20'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <div className={`h-8 w-10 shrink-0 rounded-md border ${t.deckBorder} ${t.deckBg} p-1 flex items-center justify-center`}>
                    <span className={`h-2 w-2 rounded-full ${t.ledOn}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                      {t.name}
                    </div>
                    <div className="truncate text-[11px] text-stone-500 dark:text-zinc-400">
                      {t.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
              Mechanical Switch Acoustics
            </span>
            <button
              type="button"
              onClick={() => soundEngine.playKeyPress(settings.sound, false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline dark:text-amber-400 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Test Sound</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SOUNDS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onUpdateSettings({ sound: s.id });
                  soundEngine.playKeyPress(s.id, false);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  settings.sound === s.id
                    ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-zinc-950'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-stone-200 pt-4 dark:border-zinc-800">
          {(
            [
              {
                key: 'stickyModifiers',
                label: 'Sticky / One-Shot Modifiers',
                desc: 'Tap Ctrl, Alt, Shift, or Super once for single-chord, twice to lock.',
              },
              {
                key: 'hapticFeedback',
                label: 'Haptic Tactile Vibration',
                desc: 'Triggers Android navigator.vibrate(10ms) on supported touch devices.',
              },
              {
                key: 'showQuickBar',
                label: 'Show Macro & Shortcut Strip',
                desc: 'Keep one-tap Ctrl+C/V/Z and custom macros pinned above the keys.',
              },
              {
                key: 'showAndroidKeyCodes',
                label: 'Show Android KEYCODE Legends',
                desc: 'Display underlying KeyEvent constants on every keycap.',
              },
            ] as const
          ).map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                  {toggle.label}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                  {toggle.desc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings[toggle.key]}
                onChange={(e) =>
                  onUpdateSettings({ [toggle.key]: e.target.checked })
                }
                className="h-4 w-4 accent-amber-600 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
