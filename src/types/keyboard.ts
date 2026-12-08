export type KeymapVariant = 'qwerty' | 'dvorak' | 'colemak' | 'azerty';

export type FormFactor = 'full-104' | 'tkl-80' | 'compact-75' | 'split-thumb';

export type KeyboardThemeId =
  | 'slate-pro'
  | 'aluminum-light'
  | 'thinkpad-classic'
  | 'nord-frost'
  | 'retro-1984';

export type SoundProfile = 'silent' | 'mx-blue' | 'mx-brown' | 'mx-red' | 'topre-thock';

export type HandedMode = 'full' | 'left' | 'right';

export type ModifierKey = 'shift' | 'ctrl' | 'alt' | 'meta' | 'fn';

export type ModifierState = 'off' | 'one-shot' | 'locked' | 'held';

export type TargetAppId = 'editor' | 'terminal' | 'sheet' | 'notes';

export type NavSection = 'workspace' | 'macros' | 'settings' | 'export';

export type KeyKind =
  | 'char'
  | 'modifier'
  | 'function'
  | 'nav'
  | 'action'
  | 'space'
  | 'numpad';

export interface KeyDef {
  id: string;
  label: string;
  shiftLabel?: string;
  fnLabel?: string;
  altGrLabel?: string;
  numOffLabel?: string;
  androidKeyCode: string;
  width?: number;
  kind: KeyKind;
  modifier?: ModifierKey;
  lockKey?: 'caps' | 'num' | 'scroll';
  longPressChars?: string[];
  isSpacer?: boolean;
}

export interface ModifierMap {
  shift: ModifierState;
  ctrl: ModifierState;
  alt: ModifierState;
  meta: ModifierState;
  fn: ModifierState;
}

export interface LockMap {
  caps: boolean;
  num: boolean;
  scroll: boolean;
}

export interface ClipboardItem {
  id: string;
  text: string;
  pinned: boolean;
  createdAt: number;
  sourceApp: string;
}

export interface MacroDef {
  id: string;
  name: string;
  triggerLabel: string;
  description: string;
  steps: MacroStep[];
}

export interface MacroStep {
  type: 'text' | 'key' | 'chord';
  value: string;
  modifiers?: ModifierKey[];
}

export interface KeyTelemetryEvent {
  id: string;
  timestamp: number;
  keyLabel: string;
  androidKeyCode: string;
  metaState: string[];
  action: 'DOWN' | 'UP' | 'CHORD';
  outcome: string;
}

export interface KeyboardSettings {
  keymap: KeymapVariant;
  formFactor: FormFactor;
  theme: KeyboardThemeId;
  sound: SoundProfile;
  handedMode: HandedMode;
  keyHeightPx: number;
  showFunctionRow: boolean;
  showNumpad: boolean;
  showQuickBar: boolean;
  showTrackpad: boolean;
  hapticFeedback: boolean;
  stickyModifiers: boolean;
  autoCaps: boolean;
  showAndroidKeyCodes: boolean;
}
