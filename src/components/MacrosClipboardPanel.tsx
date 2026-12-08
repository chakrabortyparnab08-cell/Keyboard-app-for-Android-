import { useState } from 'react';
import {
  Pin,
  PinOff,
  Trash2,
  ClipboardCopy,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import {
  ClipboardItem,
  KeyTelemetryEvent,
  MacroDef,
  ModifierKey,
} from '../types/keyboard';

interface MacrosClipboardPanelProps {
  clipboard: ClipboardItem[];
  onTogglePinClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onClearUnpinnedClips: () => void;
  onPasteClip: (text: string) => void;
  macros: MacroDef[];
  onRunMacro: (macro: MacroDef) => void;
  onAddMacro: (macro: MacroDef) => void;
  onDeleteMacro: (id: string) => void;
  telemetry: KeyTelemetryEvent[];
  onClearTelemetry: () => void;
}

export function MacrosClipboardPanel({
  clipboard,
  onTogglePinClip,
  onDeleteClip,
  onClearUnpinnedClips,
  onPasteClip,
  macros,
  onRunMacro,
  onAddMacro,
  onDeleteMacro,
  telemetry,
  onClearTelemetry,
}: MacrosClipboardPanelProps) {
  const [clipQuery, setClipQuery] = useState('');
  const [macroName, setMacroName] = useState('');
  const [macroTrigger, setMacroTrigger] = useState('');
  const [macroMode, setMacroMode] = useState<'text' | 'chord'>('text');
  const [macroText, setMacroText] = useState('');
  const [chordMods, setChordMods] = useState<ModifierKey[]>(['ctrl']);
  const [chordKey, setChordKey] = useState('k');

  const filteredClips = clipboard.filter((c) =>
    c.text.toLowerCase().includes(clipQuery.toLowerCase())
  );

  const toggleChordMod = (mod: ModifierKey) => {
    setChordMods((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleCreateMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!macroName.trim()) return;

    const triggerLabel =
      macroTrigger.trim() ||
      (macroMode === 'chord'
        ? `${chordMods.map((m) => m.toUpperCase()).join('+')}+${chordKey.toUpperCase()}`
        : macroName.trim().slice(0, 12));

    const newMacro: MacroDef = {
      id: `macro-${Date.now()}`,
      name: macroName.trim(),
      triggerLabel,
      description:
        macroMode === 'text'
          ? `Inserts text snippet "${macroText.slice(0, 32)}"`
          : `Dispatches chord ${triggerLabel}`,
      steps:
        macroMode === 'text'
          ? [{ type: 'text', value: macroText }]
          : [{ type: 'chord', value: chordKey.toLowerCase(), modifiers: chordMods }],
    };

    onAddMacro(newMacro);
    setMacroName('');
    setMacroTrigger('');
    setMacroText('');
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Clipboard History Manager */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
                Clipboard History
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Multi-slot buffer synced with Ctrl+C and accessible via Win+V.
              </p>
            </div>
            <button
              type="button"
              onClick={onClearUnpinnedClips}
              className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Clear Unpinned
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={clipQuery}
              onChange={(e) => setClipQuery(e.target.value)}
              placeholder="Filter clipboard entries..."
              className="w-full rounded-lg border border-stone-200 bg-stone-50 py-2 pr-3 pl-9 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          {filteredClips.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 py-8 text-center text-xs text-stone-500 dark:border-zinc-800 dark:text-zinc-400">
              No matching clipboard entries. Copy text in the Live Keyboard workspace using Ctrl+C.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800 max-h-[340px] overflow-y-auto keydeck-scroll">
              {filteredClips.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-stone-900 dark:text-zinc-100 break-all line-clamp-2">
                      {item.text}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500 dark:text-zinc-400">
                      <span>{item.sourceApp}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {item.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            Pinned
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPasteClip(item.text)}
                      title="Paste into active workspace"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePinClip(item.id)}
                      title={item.pinned ? 'Unpin' : 'Pin'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 hover:text-amber-600 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      {item.pinned ? (
                        <PinOff className="h-3.5 w-3.5 text-amber-600" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClip(item.id)}
                      title="Delete entry"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Custom PC Macros & Snippets */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Quick Shortcut & Macro Keys
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Macros appear on the keyboard quick bar and compile into MacroStore.kt on export.
            </p>
          </div>

          <div className="mb-5 divide-y divide-stone-100 dark:divide-zinc-800 max-h-[220px] overflow-y-auto keydeck-scroll">
            {macros.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                      {m.name}
                    </span>
                    <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400">
                      {m.triggerLabel}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-stone-500 dark:text-zinc-400">
                    {m.description}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRunMacro(m)}
                    title="Execute macro in active app"
                    className="flex h-8 items-center gap-1 rounded-lg bg-stone-100 px-2.5 text-xs font-medium text-stone-800 hover:bg-stone-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Play className="h-3 w-3" />
                    <span>Run</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMacro(m.id)}
                    title="Delete macro"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateMacro} className="space-y-3 border-t border-stone-200 pt-4 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                Add Custom Macro
              </span>
              <div className="flex rounded-lg bg-stone-100 p-0.5 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setMacroMode('text')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    macroMode === 'text'
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-stone-600 dark:text-zinc-400'
                  }`}
                >
                  Text Snippet
                </button>
                <button
                  type="button"
                  onClick={() => setMacroMode('chord')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    macroMode === 'chord'
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-stone-600 dark:text-zinc-400'
                  }`}
                >
                  Key Chord
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={macroName}
                onChange={(e) => setMacroName(e.target.value)}
                placeholder="Macro name (e.g. Console Log)"
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <input
                type="text"
                value={macroTrigger}
                onChange={(e) => setMacroTrigger(e.target.value)}
                placeholder="Quick bar label (optional)"
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-mono text-stone-900 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            {macroMode === 'text' ? (
              <input
                type="text"
                value={macroText}
                onChange={(e) => setMacroText(e.target.value)}
                placeholder="Text to insert (e.g. console.log();)"
                className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-mono text-stone-900 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {(['ctrl', 'alt', 'shift', 'meta'] as ModifierKey[]).map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => toggleChordMod(mod)}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-xs uppercase cursor-pointer ${
                      chordMods.includes(mod)
                        ? 'bg-amber-500 text-zinc-950 font-semibold'
                        : 'bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {mod}
                  </button>
                ))}
                <span className="text-xs text-stone-400">+</span>
                <input
                  type="text"
                  maxLength={10}
                  value={chordKey}
                  onChange={(e) => setChordKey(e.target.value)}
                  className="w-24 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-mono text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Save Macro</span>
            </button>
          </form>
        </section>
      </div>

      {/* Android KeyEvent Inspector Table */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Android KeyEvent Dispatch Log
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Real-time scan codes and MetaState flags produced as you type on KeyDeck.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearTelemetry}
            className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Clear Log
          </button>
        </div>

        {telemetry.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 py-6 text-center text-xs text-stone-500 dark:border-zinc-800 dark:text-zinc-400">
            Type on the keyboard in the Live Keyboard view to inspect Android KeyEvent packets.
          </div>
        ) : (
          <div className="overflow-x-auto keydeck-scroll">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500 dark:border-zinc-800 dark:text-zinc-400">
                  <th className="py-2 pr-4 font-medium">Time</th>
                  <th className="py-2 pr-4 font-medium">Key</th>
                  <th className="py-2 pr-4 font-medium">Android KeyCode</th>
                  <th className="py-2 pr-4 font-medium">MetaState</th>
                  <th className="py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-zinc-800/80">
                {telemetry.slice(0, 15).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2 pr-4 text-stone-500 dark:text-zinc-400 whitespace-nowrap">
                      {new Date(ev.timestamp).toLocaleTimeString([], {
                        hour12: false,
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-2 pr-4 font-semibold text-stone-900 dark:text-zinc-100 whitespace-nowrap">
                      {ev.keyLabel}
                    </td>
                    <td className="py-2 pr-4 text-amber-700 dark:text-amber-400 whitespace-nowrap">
                      {ev.androidKeyCode}
                    </td>
                    <td className="py-2 pr-4 text-stone-600 dark:text-zinc-300 whitespace-nowrap">
                      {ev.metaState.length > 0 ? ev.metaState.join(' | ') : 'NONE'}
                    </td>
                    <td className="py-2 text-stone-600 dark:text-zinc-400 truncate max-w-[240px]">
                      {ev.outcome}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
