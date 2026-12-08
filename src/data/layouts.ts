import { KeyDef, KeymapVariant, KeyboardThemeId, MacroDef } from '../types/keyboard';

export const FUNCTION_ROW: KeyDef[] = [
  { id: 'Escape', label: 'Esc', fnLabel: 'Home', androidKeyCode: 'KEYCODE_ESCAPE', width: 1.1, kind: 'action' },
  { id: 'F1', label: 'F1', fnLabel: 'Help', androidKeyCode: 'KEYCODE_F1', width: 1, kind: 'function' },
  { id: 'F2', label: 'F2', fnLabel: 'Rename', androidKeyCode: 'KEYCODE_F2', width: 1, kind: 'function' },
  { id: 'F3', label: 'F3', fnLabel: 'Find', androidKeyCode: 'KEYCODE_F3', width: 1, kind: 'function' },
  { id: 'F4', label: 'F4', fnLabel: 'Close', androidKeyCode: 'KEYCODE_F4', width: 1, kind: 'function' },
  { id: 'F5', label: 'F5', fnLabel: 'Bright-', androidKeyCode: 'KEYCODE_F5', width: 1, kind: 'function' },
  { id: 'F6', label: 'F6', fnLabel: 'Bright+', androidKeyCode: 'KEYCODE_F6', width: 1, kind: 'function' },
  { id: 'F7', label: 'F7', fnLabel: 'Prev', androidKeyCode: 'KEYCODE_F7', width: 1, kind: 'function' },
  { id: 'F8', label: 'F8', fnLabel: 'Play', androidKeyCode: 'KEYCODE_F8', width: 1, kind: 'function' },
  { id: 'F9', label: 'F9', fnLabel: 'Next', androidKeyCode: 'KEYCODE_F9', width: 1, kind: 'function' },
  { id: 'F10', label: 'F10', fnLabel: 'Mute', androidKeyCode: 'KEYCODE_F10', width: 1, kind: 'function' },
  { id: 'F11', label: 'F11', fnLabel: 'Vol-', androidKeyCode: 'KEYCODE_F11', width: 1, kind: 'function' },
  { id: 'F12', label: 'F12', fnLabel: 'Vol+', androidKeyCode: 'KEYCODE_F12', width: 1, kind: 'function' },
  { id: 'PrintScreen', label: 'PrtSc', fnLabel: 'SysRq', androidKeyCode: 'KEYCODE_SYSRQ', width: 1.05, kind: 'nav' },
  { id: 'ScrollLock', label: 'ScrLk', fnLabel: 'Break', androidKeyCode: 'KEYCODE_SCROLL_LOCK', width: 1.05, kind: 'nav', lockKey: 'scroll' },
  { id: 'Pause', label: 'Pause', fnLabel: 'Sleep', androidKeyCode: 'KEYCODE_BREAK', width: 1.05, kind: 'nav' },
];

export const NUMBER_ROW: KeyDef[] = [
  { id: 'Backquote', label: '`', shiftLabel: '~', altGrLabel: '¬', androidKeyCode: 'KEYCODE_GRAVE', width: 1, kind: 'char', longPressChars: ['`', '~', '¦', '¬'] },
  { id: 'Digit1', label: '1', shiftLabel: '!', altGrLabel: '¡', androidKeyCode: 'KEYCODE_1', width: 1, kind: 'char', longPressChars: ['1', '¹', '½', '⅓', '¡'] },
  { id: 'Digit2', label: '2', shiftLabel: '@', altGrLabel: '²', androidKeyCode: 'KEYCODE_2', width: 1, kind: 'char', longPressChars: ['2', '²', '⅔', '⅖'] },
  { id: 'Digit3', label: '3', shiftLabel: '#', altGrLabel: '³', androidKeyCode: 'KEYCODE_3', width: 1, kind: 'char', longPressChars: ['3', '³', '¾', '⅜'] },
  { id: 'Digit4', label: '4', shiftLabel: '$', altGrLabel: '€', androidKeyCode: 'KEYCODE_4', width: 1, kind: 'char', longPressChars: ['4', '$', '€', '£', '¥', '¢', '₹'] },
  { id: 'Digit5', label: '5', shiftLabel: '%', altGrLabel: '‰', androidKeyCode: 'KEYCODE_5', width: 1, kind: 'char', longPressChars: ['5', '%', '‰', '⅝'] },
  { id: 'Digit6', label: '6', shiftLabel: '^', altGrLabel: '↑', androidKeyCode: 'KEYCODE_6', width: 1, kind: 'char', longPressChars: ['6', '^', '↑', 'ˆ'] },
  { id: 'Digit7', label: '7', shiftLabel: '&', altGrLabel: '§', androidKeyCode: 'KEYCODE_7', width: 1, kind: 'char', longPressChars: ['7', '&', '§', '⅞'] },
  { id: 'Digit8', label: '8', shiftLabel: '*', altGrLabel: '×', androidKeyCode: 'KEYCODE_8', width: 1, kind: 'char', longPressChars: ['8', '*', '×', '•', '∞'] },
  { id: 'Digit9', label: '9', shiftLabel: '(', altGrLabel: '‹', androidKeyCode: 'KEYCODE_9', width: 1, kind: 'char', longPressChars: ['9', '(', '[', '{', '‹'] },
  { id: 'Digit0', label: '0', shiftLabel: ')', altGrLabel: '›', androidKeyCode: 'KEYCODE_0', width: 1, kind: 'char', longPressChars: ['0', ')', ']', '}', '°', '∅'] },
  { id: 'Minus', label: '-', shiftLabel: '_', altGrLabel: '—', androidKeyCode: 'KEYCODE_MINUS', width: 1, kind: 'char', longPressChars: ['-', '_', '–', '—', '±'] },
  { id: 'Equal', label: '=', shiftLabel: '+', altGrLabel: '≠', androidKeyCode: 'KEYCODE_EQUALS', width: 1, kind: 'char', longPressChars: ['=', '+', '≠', '≈', '≤', '≥'] },
  { id: 'Backspace', label: 'Bksp', androidKeyCode: 'KEYCODE_DEL', width: 2, kind: 'action' },
];

const ALPHA_MAPS: Record<
  KeymapVariant,
  {
    row1: string[];
    row2: string[];
    row3: string[];
  }
> = {
  qwerty: {
    row1: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    row2: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    row3: ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
  dvorak: {
    row1: ["'", ',', '.', 'p', 'y', 'f', 'g', 'c', 'r', 'l'],
    row2: ['a', 'o', 'e', 'u', 'i', 'd', 'h', 't', 'n'],
    row3: [';', 'q', 'j', 'k', 'x', 'b', 'm'],
  },
  colemak: {
    row1: ['q', 'w', 'f', 'p', 'g', 'j', 'l', 'u', 'y', ';'],
    row2: ['a', 'r', 's', 't', 'd', 'h', 'n', 'e', 'i'],
    row3: ['z', 'x', 'c', 'v', 'b', 'k', 'm'],
  },
  azerty: {
    row1: ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    row2: ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    row3: ['w', 'x', 'c', 'v', 'b', 'n', 'm'],
  },
};

const ACCENT_MAP: Record<string, string[]> = {
  a: ['á', 'à', 'â', 'ä', 'ã', 'å', 'æ'],
  e: ['é', 'è', 'ê', 'ë', '€', 'ē'],
  i: ['í', 'ì', 'î', 'ï', 'ī'],
  o: ['ó', 'ò', 'ô', 'ö', 'õ', 'ø', 'œ'],
  u: ['ú', 'ù', 'û', 'ü', 'ū'],
  c: ['ç', '©', 'č', 'ć'],
  n: ['ñ', 'ń'],
  s: ['ß', 'ś', 'š', '§'],
  y: ['ÿ', '¥'],
  z: ['ž', 'ź', 'ż'],
  d: ['ð', 'đ'],
  l: ['ł', '£', 'λ'],
};

const ALTGR_MAP: Record<string, string> = {
  a: 'æ',
  e: '€',
  r: '®',
  t: '™',
  c: '©',
  s: 'ß',
  d: '°',
  m: 'µ',
  l: 'λ',
  p: 'π',
  n: 'ñ',
  u: 'ü',
  o: 'ø',
};

const PUNCT_SHIFT: Record<string, string> = {
  ',': '<',
  '.': '>',
  "'": '"',
  ';': ':',
  '/': '?',
  '[': '{',
  ']': '}',
  '\\': '|',
};

function makeCharKey(ch: string, slotId: string, androidKeyCode?: string): KeyDef {
  const isLetter = /^[a-z]$/.test(ch);
  const code =
    androidKeyCode ??
    (isLetter
      ? `KEYCODE_${ch.toUpperCase()}`
      : ch === ','
      ? 'KEYCODE_COMMA'
      : ch === '.'
      ? 'KEYCODE_PERIOD'
      : ch === ';'
      ? 'KEYCODE_SEMICOLON'
      : ch === "'"
      ? 'KEYCODE_APOSTROPHE'
      : 'KEYCODE_UNKNOWN');

  return {
    id: slotId,
    label: isLetter ? ch.toUpperCase() : ch,
    shiftLabel: isLetter ? ch.toUpperCase() : PUNCT_SHIFT[ch] ?? ch,
    altGrLabel: ALTGR_MAP[ch],
    androidKeyCode: code,
    width: 1,
    kind: 'char',
    longPressChars: ACCENT_MAP[ch],
  };
}

export function buildMainRows(variant: KeymapVariant, includeNavColumn = true): KeyDef[][] {
  const map = ALPHA_MAPS[variant];

  const row2Tail: KeyDef[] =
    variant === 'dvorak'
      ? [
          { id: 'BracketLeft', label: '/', shiftLabel: '?', androidKeyCode: 'KEYCODE_SLASH', width: 1, kind: 'char' },
          { id: 'BracketRight', label: '=', shiftLabel: '+', androidKeyCode: 'KEYCODE_EQUALS', width: 1, kind: 'char' },
          { id: 'Backslash', label: '\\', shiftLabel: '|', androidKeyCode: 'KEYCODE_BACKSLASH', width: 1.5, kind: 'char' },
        ]
      : [
          { id: 'BracketLeft', label: '[', shiftLabel: '{', androidKeyCode: 'KEYCODE_LEFT_BRACKET', width: 1, kind: 'char' },
          { id: 'BracketRight', label: ']', shiftLabel: '}', androidKeyCode: 'KEYCODE_RIGHT_BRACKET', width: 1, kind: 'char' },
          { id: 'Backslash', label: '\\', shiftLabel: '|', androidKeyCode: 'KEYCODE_BACKSLASH', width: 1.5, kind: 'char' },
        ];

  const row3Tail: KeyDef[] =
    variant === 'colemak'
      ? [
          { id: 'Semicolon', label: 'o', shiftLabel: 'O', androidKeyCode: 'KEYCODE_O', width: 1, kind: 'char', longPressChars: ACCENT_MAP.o },
          { id: 'Quote', label: "'", shiftLabel: '"', androidKeyCode: 'KEYCODE_APOSTROPHE', width: 1, kind: 'char' },
        ]
      : variant === 'dvorak'
      ? [
          { id: 'Semicolon', label: 's', shiftLabel: 'S', androidKeyCode: 'KEYCODE_S', width: 1, kind: 'char', longPressChars: ACCENT_MAP.s },
          { id: 'Quote', label: '-', shiftLabel: '_', androidKeyCode: 'KEYCODE_MINUS', width: 1, kind: 'char' },
        ]
      : [
          { id: 'Semicolon', label: ';', shiftLabel: ':', androidKeyCode: 'KEYCODE_SEMICOLON', width: 1, kind: 'char' },
          { id: 'Quote', label: "'", shiftLabel: '"', androidKeyCode: 'KEYCODE_APOSTROPHE', width: 1, kind: 'char' },
        ];

  const row4Tail: KeyDef[] =
    variant === 'dvorak'
      ? [
          { id: 'Comma', label: 'w', shiftLabel: 'W', androidKeyCode: 'KEYCODE_W', width: 1, kind: 'char' },
          { id: 'Period', label: 'v', shiftLabel: 'V', androidKeyCode: 'KEYCODE_V', width: 1, kind: 'char' },
          { id: 'Slash', label: 'z', shiftLabel: 'Z', androidKeyCode: 'KEYCODE_Z', width: 1, kind: 'char', longPressChars: ACCENT_MAP.z },
        ]
      : [
          { id: 'Comma', label: ',', shiftLabel: '<', androidKeyCode: 'KEYCODE_COMMA', width: 1, kind: 'char' },
          { id: 'Period', label: '.', shiftLabel: '>', androidKeyCode: 'KEYCODE_PERIOD', width: 1, kind: 'char' },
          { id: 'Slash', label: '/', shiftLabel: '?', androidKeyCode: 'KEYCODE_SLASH', width: 1, kind: 'char', longPressChars: ['/', '\\', '÷', '|'] },
        ];

  const qwertyRow: KeyDef[] = [
    { id: 'Tab', label: 'Tab', fnLabel: 'Indent', androidKeyCode: 'KEYCODE_TAB', width: 1.5, kind: 'action' },
    ...map.row1.map((ch, idx) => makeCharKey(ch, `R1_${idx}`)),
    ...row2Tail,
  ];

  const homeRow: KeyDef[] = [
    { id: 'CapsLock', label: 'Caps', androidKeyCode: 'KEYCODE_CAPS_LOCK', width: 1.75, kind: 'modifier', lockKey: 'caps' },
    ...map.row2.map((ch, idx) => makeCharKey(ch, `R2_${idx}`)),
    ...row3Tail,
    { id: 'Enter', label: 'Enter', androidKeyCode: 'KEYCODE_ENTER', width: 2.25, kind: 'action' },
  ];

  const shiftRow: KeyDef[] = [
    { id: 'ShiftLeft', label: 'Shift', androidKeyCode: 'KEYCODE_SHIFT_LEFT', width: 2.25, kind: 'modifier', modifier: 'shift' },
    ...map.row3.map((ch, idx) => makeCharKey(ch, `R3_${idx}`)),
    ...row4Tail,
    { id: 'ShiftRight', label: 'Shift', androidKeyCode: 'KEYCODE_SHIFT_RIGHT', width: 1.75, kind: 'modifier', modifier: 'shift' },
    ...(includeNavColumn
      ? [{ id: 'ArrowUp', label: '↑', fnLabel: 'PgUp', androidKeyCode: 'KEYCODE_DPAD_UP', width: 1, kind: 'nav' as const }]
      : []),
  ];

  const bottomRow: KeyDef[] = [
    { id: 'ControlLeft', label: 'Ctrl', androidKeyCode: 'KEYCODE_CTRL_LEFT', width: 1.25, kind: 'modifier', modifier: 'ctrl' },
    { id: 'MetaLeft', label: 'Super', androidKeyCode: 'KEYCODE_META_LEFT', width: 1.15, kind: 'modifier', modifier: 'meta' },
    { id: 'AltLeft', label: 'Alt', androidKeyCode: 'KEYCODE_ALT_LEFT', width: 1.15, kind: 'modifier', modifier: 'alt' },
    { id: 'Space', label: 'Space  ·  Swipe to Move Cursor', androidKeyCode: 'KEYCODE_SPACE', width: 5.5, kind: 'space' },
    { id: 'AltRight', label: 'AltGr', androidKeyCode: 'KEYCODE_ALT_RIGHT', width: 1.15, kind: 'modifier', modifier: 'alt' },
    { id: 'Fn', label: 'Fn', androidKeyCode: 'KEYCODE_FUNCTION', width: 1.05, kind: 'modifier', modifier: 'fn' },
    { id: 'ControlRight', label: 'Ctrl', androidKeyCode: 'KEYCODE_CTRL_RIGHT', width: 1.15, kind: 'modifier', modifier: 'ctrl' },
    ...(includeNavColumn
      ? [
          { id: 'ArrowLeft', label: '←', fnLabel: 'Home', androidKeyCode: 'KEYCODE_DPAD_LEFT', width: 1, kind: 'nav' as const },
          { id: 'ArrowDown', label: '↓', fnLabel: 'PgDn', androidKeyCode: 'KEYCODE_DPAD_DOWN', width: 1, kind: 'nav' as const },
          { id: 'ArrowRight', label: '→', fnLabel: 'End', androidKeyCode: 'KEYCODE_DPAD_RIGHT', width: 1, kind: 'nav' as const },
        ]
      : []),
  ];

  return [NUMBER_ROW, qwertyRow, homeRow, shiftRow, bottomRow];
}

export const NAV_CLUSTER_ROWS: KeyDef[][] = [
  [
    { id: 'Insert', label: 'Ins', androidKeyCode: 'KEYCODE_INSERT', width: 1, kind: 'nav' },
    { id: 'Home', label: 'Home', androidKeyCode: 'KEYCODE_MOVE_HOME', width: 1, kind: 'nav' },
    { id: 'PageUp', label: 'PgUp', androidKeyCode: 'KEYCODE_PAGE_UP', width: 1, kind: 'nav' },
  ],
  [
    { id: 'Delete', label: 'Del', androidKeyCode: 'KEYCODE_FORWARD_DEL', width: 1, kind: 'nav' },
    { id: 'End', label: 'End', androidKeyCode: 'KEYCODE_MOVE_END', width: 1, kind: 'nav' },
    { id: 'PageDown', label: 'PgDn', androidKeyCode: 'KEYCODE_PAGE_DOWN', width: 1, kind: 'nav' },
  ],
];

export const NUMPAD_ROWS: KeyDef[][] = [
  [
    { id: 'NumLock', label: 'Num', androidKeyCode: 'KEYCODE_NUM_LOCK', width: 1, kind: 'modifier', lockKey: 'num' },
    { id: 'NumpadDivide', label: '/', androidKeyCode: 'KEYCODE_NUMPAD_DIVIDE', width: 1, kind: 'numpad' },
    { id: 'NumpadMultiply', label: '*', androidKeyCode: 'KEYCODE_NUMPAD_MULTIPLY', width: 1, kind: 'numpad' },
    { id: 'NumpadSubtract', label: '-', androidKeyCode: 'KEYCODE_NUMPAD_SUBTRACT', width: 1, kind: 'numpad' },
  ],
  [
    { id: 'Numpad7', label: '7', numOffLabel: 'Home', androidKeyCode: 'KEYCODE_NUMPAD_7', width: 1, kind: 'numpad' },
    { id: 'Numpad8', label: '8', numOffLabel: '↑', androidKeyCode: 'KEYCODE_NUMPAD_8', width: 1, kind: 'numpad' },
    { id: 'Numpad9', label: '9', numOffLabel: 'PgUp', androidKeyCode: 'KEYCODE_NUMPAD_9', width: 1, kind: 'numpad' },
    { id: 'NumpadAdd', label: '+', androidKeyCode: 'KEYCODE_NUMPAD_ADD', width: 1, kind: 'numpad' },
  ],
  [
    { id: 'Numpad4', label: '4', numOffLabel: '←', androidKeyCode: 'KEYCODE_NUMPAD_4', width: 1, kind: 'numpad' },
    { id: 'Numpad5', label: '5', numOffLabel: '•', androidKeyCode: 'KEYCODE_NUMPAD_5', width: 1, kind: 'numpad' },
    { id: 'Numpad6', label: '6', numOffLabel: '→', androidKeyCode: 'KEYCODE_NUMPAD_6', width: 1, kind: 'numpad' },
    { id: 'NumpadEqual', label: '=', androidKeyCode: 'KEYCODE_NUMPAD_EQUALS', width: 1, kind: 'numpad' },
  ],
  [
    { id: 'Numpad1', label: '1', numOffLabel: 'End', androidKeyCode: 'KEYCODE_NUMPAD_1', width: 1, kind: 'numpad' },
    { id: 'Numpad2', label: '2', numOffLabel: '↓', androidKeyCode: 'KEYCODE_NUMPAD_2', width: 1, kind: 'numpad' },
    { id: 'Numpad3', label: '3', numOffLabel: 'PgDn', androidKeyCode: 'KEYCODE_NUMPAD_3', width: 1, kind: 'numpad' },
    { id: 'NumpadEnter', label: 'Ent', androidKeyCode: 'KEYCODE_NUMPAD_ENTER', width: 1, kind: 'action' },
  ],
  [
    { id: 'Numpad0', label: '0', numOffLabel: 'Ins', androidKeyCode: 'KEYCODE_NUMPAD_0', width: 2, kind: 'numpad' },
    { id: 'NumpadDecimal', label: '.', numOffLabel: 'Del', androidKeyCode: 'KEYCODE_NUMPAD_DOT', width: 1, kind: 'numpad' },
    { id: 'NumpadComma', label: ',', androidKeyCode: 'KEYCODE_NUMPAD_COMMA', width: 1, kind: 'numpad' },
  ],
];

export const EMOJI_SETS: { category: string; items: string[] }[] = [
  {
    category: 'Work & Code',
    items: ['⌘', '⌥', '⇧', '⌃', '⏎', '⌫', '⇥', '⎋', '🚀', '⚡', '🐛', '🔧', '📦', '🔒', '✅', '⚠️'],
  },
  {
    category: 'Symbols & Math',
    items: ['→', '←', '↑', '↓', '↔', '⇒', '≠', '≈', '≤', '≥', '±', '×', '÷', '∞', '√', '∑', 'π', 'λ', '°', '€', '£', '¥', '₹', '©', '®', '™', '§', '•', '—', '…'],
  },
  {
    category: 'Expressions',
    items: ['😀', '😂', '🤔', '🙌', '👍', '🔥', '✨', '🎯', '💡', '📌', '🎉', '🙏', '😎', '🤝', '👀', '💬'],
  },
  {
    category: 'Kaomoji',
    items: ['¯\\_(ツ)_/¯', '(╯°□°)╯︵ ┻━┻', '┬─┬ノ( º _ ºノ)', '(•_•) / ( •_•)>⌐■-■ / (⌐■_■)', '(づ｡◕‿‿◕｡)づ', 'ಠ_ಠ'],
  },
];

export const DEFAULT_MACROS: MacroDef[] = [
  {
    id: 'macro-copy',
    name: 'Copy Selection',
    triggerLabel: 'Ctrl+C',
    description: 'Copies selected text into the system and KeyDeck clipboard history.',
    steps: [{ type: 'chord', value: 'c', modifiers: ['ctrl'] }],
  },
  {
    id: 'macro-paste',
    name: 'Paste Latest',
    triggerLabel: 'Ctrl+V',
    description: 'Pastes the active clipboard item at the current cursor position.',
    steps: [{ type: 'chord', value: 'v', modifiers: ['ctrl'] }],
  },
  {
    id: 'macro-undo',
    name: 'Undo Edit',
    triggerLabel: 'Ctrl+Z',
    description: 'Reverts the last text edit in the active Android target field.',
    steps: [{ type: 'chord', value: 'z', modifiers: ['ctrl'] }],
  },
  {
    id: 'macro-find',
    name: 'Find in File',
    triggerLabel: 'Ctrl+F',
    description: 'Opens the inline search bar to locate matching lines or symbols.',
    steps: [{ type: 'chord', value: 'f', modifiers: ['ctrl'] }],
  },
  {
    id: 'macro-git-commit',
    name: 'Git Commit Template',
    triggerLabel: 'M1: git',
    description: 'Types a structured commit command and places cursor inside quotes.',
    steps: [
      { type: 'text', value: 'git commit -m "feat: "' },
      { type: 'key', value: 'ArrowLeft' },
    ],
  },
  {
    id: 'macro-adb-ime',
    name: 'ADB Enable IME',
    triggerLabel: 'M2: adb',
    description: 'Inserts the Android Debug Bridge command to activate KeyDeck IME.',
    steps: [{ type: 'text', value: 'adb shell ime enable com.keydeck.ime/.PcKeyboardService' }],
  },
];

export interface ThemePalette {
  id: KeyboardThemeId;
  name: string;
  description: string;
  deckBg: string;
  deckBorder: string;
  charKey: string;
  modKey: string;
  accentKey: string;
  accentActive: string;
  legendPrimary: string;
  legendSecondary: string;
  ledOn: string;
}

export const KEYBOARD_THEMES: Record<KeyboardThemeId, ThemePalette> = {
  'slate-pro': {
    id: 'slate-pro',
    name: 'Obsidian Deck',
    description: 'Matte anodized dark graphite with amber status LEDs.',
    deckBg: 'bg-zinc-900',
    deckBorder: 'border-zinc-800',
    charKey: 'bg-zinc-800 hover:bg-zinc-750 text-zinc-100 border-b-2 border-zinc-950 shadow-sm',
    modKey: 'bg-zinc-950/80 hover:bg-zinc-800 text-zinc-300 border-b-2 border-black shadow-sm',
    accentKey: 'bg-amber-600 hover:bg-amber-500 text-zinc-950 border-b-2 border-amber-800 font-semibold',
    accentActive: 'bg-amber-500 text-zinc-950 border-b-2 border-amber-700 ring-1 ring-amber-300/60',
    legendPrimary: 'text-zinc-100',
    legendSecondary: 'text-zinc-400',
    ledOn: 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.85)]',
  },
  'aluminum-light': {
    id: 'aluminum-light',
    name: 'Silver Aluminum',
    description: 'Precision machined bright silver chassis with crisp charcoal legends.',
    deckBg: 'bg-stone-200',
    deckBorder: 'border-stone-300',
    charKey: 'bg-white hover:bg-stone-50 text-stone-900 border-b-2 border-stone-300 shadow-sm',
    modKey: 'bg-stone-300/90 hover:bg-stone-300 text-stone-800 border-b-2 border-stone-400 shadow-sm',
    accentKey: 'bg-stone-900 hover:bg-stone-800 text-white border-b-2 border-black font-semibold',
    accentActive: 'bg-sky-600 text-white border-b-2 border-sky-800 ring-1 ring-sky-400/50',
    legendPrimary: 'text-stone-900',
    legendSecondary: 'text-stone-500',
    ledOn: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]',
  },
  'thinkpad-classic': {
    id: 'thinkpad-classic',
    name: 'Workstation Classic',
    description: 'Stealth matte black keycaps paired with crimson TrackPoint accents.',
    deckBg: 'bg-neutral-950',
    deckBorder: 'border-neutral-800',
    charKey: 'bg-neutral-900 hover:bg-neutral-800 text-neutral-100 border-b-2 border-black shadow-sm',
    modKey: 'bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 border-b-2 border-neutral-950 shadow-sm',
    accentKey: 'bg-rose-600 hover:bg-rose-500 text-white border-b-2 border-rose-900 font-semibold',
    accentActive: 'bg-rose-600 text-white border-b-2 border-rose-900 ring-1 ring-rose-400/60',
    legendPrimary: 'text-neutral-100',
    legendSecondary: 'text-neutral-400',
    ledOn: 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.85)]',
  },
  'nord-frost': {
    id: 'nord-frost',
    name: 'Nordic Slate',
    description: 'Arctic slate keycaps with frost-blue modifier highlights.',
    deckBg: 'bg-slate-900',
    deckBorder: 'border-slate-800',
    charKey: 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-b-2 border-slate-950 shadow-sm',
    modKey: 'bg-slate-950/75 hover:bg-slate-800 text-slate-300 border-b-2 border-slate-950 shadow-sm',
    accentKey: 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-b-2 border-sky-700 font-semibold',
    accentActive: 'bg-sky-500 text-slate-950 border-b-2 border-sky-700 ring-1 ring-sky-300/60',
    legendPrimary: 'text-slate-100',
    legendSecondary: 'text-slate-400',
    ledOn: 'bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.85)]',
  },
  'retro-1984': {
    id: 'retro-1984',
    name: 'Model M 1984',
    description: 'Warm pebble beige and stone-gray two-tone PBT keycaps.',
    deckBg: 'bg-[#d8d2c5]',
    deckBorder: 'border-[#bdb5a4]',
    charKey: 'bg-[#f4efe6] hover:bg-[#faf7f0] text-stone-900 border-b-2 border-[#bfb6a5] shadow-sm',
    modKey: 'bg-[#c5beb0] hover:bg-[#b8b0a1] text-stone-900 border-b-2 border-[#9f9787] shadow-sm',
    accentKey: 'bg-orange-700 hover:bg-orange-600 text-white border-b-2 border-orange-900 font-semibold',
    accentActive: 'bg-emerald-700 text-white border-b-2 border-emerald-900 ring-1 ring-emerald-400/50',
    legendPrimary: 'text-stone-900',
    legendSecondary: 'text-stone-600',
    ledOn: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.8)]',
  },
};
