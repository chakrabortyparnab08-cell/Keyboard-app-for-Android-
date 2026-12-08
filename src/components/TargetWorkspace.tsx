import { useEffect, useRef, useState } from 'react';
import {
  Code2,
  Terminal,
  Table2,
  FileText,
  Search,
  X,
  RotateCcw,
  Sun,
  Moon,
  Smartphone,
  Monitor,
} from 'lucide-react';
import { TargetAppId } from '../types/keyboard';

export interface EditorState {
  text: string;
  selStart: number;
  selEnd: number;
  insertMode: boolean; // false = normal insert, true = overwrite (INS)
}

interface TargetWorkspaceProps {
  activeApp: TargetAppId;
  onChangeApp: (app: TargetAppId) => void;
  editor: EditorState;
  onUpdateEditor: (next: EditorState) => void;
  terminalLines: string[];
  terminalInput: string;
  onTerminalInputChange: (val: string) => void;
  sheetCells: Record<string, string>;
  activeCell: string;
  editingCell: boolean;
  onSelectCell: (cellId: string, startEdit?: boolean) => void;
  onChangeCellValue: (cellId: string, val: string) => void;
  notesText: string;
  onNotesChange: (val: string) => void;
  findOpen: boolean;
  onCloseFind: () => void;
  findQuery: string;
  onFindQueryChange: (q: string) => void;
  onFindNext: () => void;
  altTabOpen: boolean;
  altTabIndex: number;
  statusToast: string | null;
  uiDark: boolean;
  onToggleUiDark: () => void;
  deviceFrame: 'desktop' | 'phone';
  onToggleDeviceFrame: () => void;
  onResetWorkspace: () => void;
}

const APP_TABS: { id: TargetAppId; label: string; icon: typeof Code2 }[] = [
  { id: 'editor', label: 'Code Editor', icon: Code2 },
  { id: 'terminal', label: 'SSH Terminal', icon: Terminal },
  { id: 'sheet', label: 'Calc Sheet', icon: Table2 },
  { id: 'notes', label: 'Notes', icon: FileText },
];

const COLS = ['A', 'B', 'C', 'D'];
const ROWS = [1, 2, 3, 4, 5];

function evalSheetCell(raw: string, cells: Record<string, string>): string {
  if (!raw.startsWith('=')) return raw;
  const expr = raw.slice(1).trim().toUpperCase();
  const sumMatch = expr.match(/^SUM\(([A-D][1-5]):([A-D][1-5])\)$/);
  if (sumMatch) {
    const startCol = COLS.indexOf(sumMatch[1][0]);
    const startRow = Number(sumMatch[1][1]);
    const endCol = COLS.indexOf(sumMatch[2][0]);
    const endRow = Number(sumMatch[2][1]);
    let total = 0;
    for (let c = Math.min(startCol, endCol); c <= Math.max(startCol, endCol); c++) {
      for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
        const val = parseFloat(cells[`${COLS[c]}${r}`] || '0');
        if (!Number.isNaN(val)) total += val;
      }
    }
    return Number.isInteger(total) ? String(total) : total.toFixed(2);
  }
  // Simple cell arithmetic e.g. =B2*C2 or =12+8
  try {
    const replaced = expr.replace(/[A-D][1-5]/g, (ref) => {
      const v = parseFloat(cells[ref] || '0');
      return Number.isNaN(v) ? '0' : String(v);
    });
    if (/^[0-9+\-*/().\s]+$/.test(replaced)) {
      const result = Function(`"use strict"; return (${replaced})`)();
      if (typeof result === 'number' && Number.isFinite(result)) {
        return Number.isInteger(result) ? String(result) : result.toFixed(2);
      }
    }
  } catch {
    return '#ERR';
  }
  return raw;
}

export function TargetWorkspace({
  activeApp,
  onChangeApp,
  editor,
  onUpdateEditor,
  terminalLines,
  terminalInput,
  onTerminalInputChange,
  sheetCells,
  activeCell,
  editingCell,
  onSelectCell,
  onChangeCellValue,
  notesText,
  onNotesChange,
  findOpen,
  onCloseFind,
  findQuery,
  onFindQueryChange,
  onFindNext,
  altTabOpen,
  altTabIndex,
  statusToast,
  uiDark,
  onToggleUiDark,
  deviceFrame,
  onToggleDeviceFrame,
  onResetWorkspace,
}: TargetWorkspaceProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const [lineCount, setLineCount] = useState(1);

  useEffect(() => {
    setLineCount(editor.text.split('\n').length);
  }, [editor.text]);

  useEffect(() => {
    if (activeApp === 'editor' && textareaRef.current) {
      const el = textareaRef.current;
      if (el.selectionStart !== editor.selStart || el.selectionEnd !== editor.selEnd) {
        el.setSelectionRange(editor.selStart, editor.selEnd);
      }
    }
  }, [activeApp, editor.selStart, editor.selEnd]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [terminalLines]);

  const currentLineCol = (() => {
    const before = editor.text.slice(0, editor.selStart);
    const lines = before.split('\n');
    return { line: lines.length, col: lines[lines.length - 1].length + 1 };
  })();

  const findMatches = (() => {
    if (!findQuery) return 0;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = editor.text.match(new RegExp(escaped, 'gi'));
    return m ? m.length : 0;
  })();

  return (
    <div
      className={`relative flex flex-col rounded-2xl border border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden transition-all ${
        deviceFrame === 'phone' ? 'mx-auto w-full max-w-[430px]' : 'w-full'
      }`}
    >
      {/* Android / Target App Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="flex items-center gap-1 overflow-x-auto keydeck-scroll">
          {APP_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeApp === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeApp(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-stone-900 shadow-xs border border-stone-200 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700'
                    : 'text-stone-600 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleDeviceFrame}
            title={deviceFrame === 'phone' ? 'Expand to Desktop Width' : 'Preview Phone Width'}
            className="flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
          >
            {deviceFrame === 'phone' ? (
              <>
                <Monitor className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Desktop</span>
              </>
            ) : (
              <>
                <Smartphone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Phone</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleUiDark}
            title="Toggle Light / Dark Theme"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {uiDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onResetWorkspace}
            title="Reset sample document"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Find Bar (triggered by Ctrl+F or F3) */}
      {findOpen && activeApp === 'editor' && (
        <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-amber-50/70 px-3 py-1.5 dark:border-zinc-800 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Search className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => onFindQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onFindNext();
                } else if (e.key === 'Escape') {
                  onCloseFind();
                }
              }}
              placeholder="Find in editor (Enter for next)"
              className="w-full bg-transparent text-xs font-mono text-stone-900 placeholder:text-stone-400 focus:outline-none dark:text-zinc-100"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono tabular-nums text-stone-500 dark:text-zinc-400">
              {findMatches} matches
            </span>
            <button
              type="button"
              onClick={onFindNext}
              className="rounded px-2 py-0.5 text-[11px] font-medium bg-stone-900 text-white dark:bg-amber-500 dark:text-zinc-950 cursor-pointer"
            >
              Next (F3)
            </button>
            <button
              type="button"
              onClick={onCloseFind}
              className="p-1 text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Active Target App Viewport */}
      <div className="relative h-[220px] sm:h-[250px] overflow-hidden">
        {activeApp === 'editor' && (
          <div className="flex h-full">
            <div
              aria-hidden="true"
              className="select-none border-r border-stone-200 bg-stone-50 px-2.5 py-3 text-right font-mono text-xs leading-6 text-stone-400 tabular-nums dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-600 overflow-hidden"
            >
              {Array.from({ length: Math.max(lineCount, 8) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              value={editor.text}
              onChange={(e) =>
                onUpdateEditor({
                  ...editor,
                  text: e.target.value,
                  selStart: e.target.selectionStart,
                  selEnd: e.target.selectionEnd,
                })
              }
              onSelect={(e) => {
                const target = e.currentTarget;
                onUpdateEditor({
                  ...editor,
                  selStart: target.selectionStart,
                  selEnd: target.selectionEnd,
                });
              }}
              spellCheck={false}
              className="h-full w-full resize-none bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-stone-900 focus:outline-none dark:text-zinc-100"
              placeholder="Tap keys on the PC keyboard below or type directly..."
            />
          </div>
        )}

        {activeApp === 'terminal' && (
          <div className="flex h-full flex-col bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-200 overflow-y-auto keydeck-scroll">
            <div className="space-y-0.5">
              {terminalLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.startsWith('$ ')
                      ? 'text-amber-400 font-medium'
                      : line.startsWith('err:')
                      ? 'text-rose-400'
                      : 'text-zinc-300'
                  }
                >
                  {line}
                </div>
              ))}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-emerald-400">
              <span className="shrink-0">android@keydeck:~$</span>
              <input
                type="text"
                value={terminalInput}
                onChange={(e) => onTerminalInputChange(e.target.value)}
                placeholder="Type 'help', 'ime status', 'ls', or press Tab..."
                className="w-full bg-transparent text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
              />
            </div>
            <div ref={terminalEndRef} />
          </div>
        )}

        {activeApp === 'sheet' && (
          <div className="h-full overflow-auto p-3 keydeck-scroll">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded bg-stone-200 px-2 py-0.5 font-semibold text-stone-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {activeCell}
                </span>
                <span className="truncate text-stone-600 dark:text-zinc-400">
                  {sheetCells[activeCell] || '(empty — press F2 or type via Numpad)'}
                </span>
              </div>
              <span className="text-[11px] text-stone-500 dark:text-zinc-400 shrink-0">
                {editingCell ? 'Editing' : 'Navigate: Arrows / Tab'}
              </span>
            </div>
            <table className="w-full border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr>
                  <th className="w-10 border border-stone-200 bg-stone-100 p-1.5 text-stone-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500" />
                  {COLS.map((c) => (
                    <th
                      key={c}
                      className="border border-stone-200 bg-stone-100 p-1.5 font-semibold text-stone-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r}>
                    <td className="border border-stone-200 bg-stone-50 p-1.5 text-center font-semibold text-stone-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-500">
                      {r}
                    </td>
                    {COLS.map((c) => {
                      const id = `${c}${r}`;
                      const isSelected = activeCell === id;
                      const raw = sheetCells[id] ?? '';
                      const display = evalSheetCell(raw, sheetCells);
                      return (
                        <td
                          key={id}
                          onClick={() => onSelectCell(id, false)}
                          onDoubleClick={() => onSelectCell(id, true)}
                          className={`border border-stone-200 p-1.5 cursor-pointer transition-colors dark:border-zinc-800 ${
                            isSelected
                              ? 'bg-amber-50 ring-2 ring-inset ring-amber-500 dark:bg-amber-950/30'
                              : 'hover:bg-stone-50 dark:hover:bg-zinc-800/50'
                          }`}
                        >
                          {isSelected && editingCell ? (
                            <input
                              type="text"
                              value={raw}
                              onChange={(e) => onChangeCellValue(id, e.target.value)}
                              autoFocus
                              className="w-full bg-transparent focus:outline-none text-stone-900 dark:text-zinc-100"
                            />
                          ) : (
                            <span className={raw.startsWith('=') ? 'text-amber-700 dark:text-amber-400 font-semibold' : ''}>
                              {display}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeApp === 'notes' && (
          <textarea
            value={notesText}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Write quick notes, test emojis, Kaomoji, accents (hold E/A/O), and Win+V clipboard history..."
            className="h-full w-full resize-none bg-transparent p-4 text-sm leading-relaxed text-stone-900 focus:outline-none dark:text-zinc-100"
          />
        )}

        {/* Alt+Tab App Switcher Overlay */}
        {altTabOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-stone-950/55 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-zinc-100 shadow-2xl">
              <div className="mb-3 text-xs font-medium text-zinc-400">
                App Switcher (Alt + Tab)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {APP_TABS.map((tab, idx) => {
                  const Icon = tab.icon;
                  const highlighted = idx === altTabIndex;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onChangeApp(tab.id)}
                      className={`flex items-center gap-2.5 rounded-lg p-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                        highlighted
                          ? 'bg-amber-500 text-zinc-950 font-semibold'
                          : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Transient Action Feedback Toast */}
        {statusToast && (
          <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-lg bg-stone-900/90 px-2.5 py-1 text-[11px] font-medium text-white shadow-md dark:bg-zinc-800/95">
            {statusToast}
          </div>
        )}
      </div>

      {/* Quiet Metadata Footer Strip */}
      <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] text-stone-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
        <div className="flex items-center gap-2 font-mono tabular-nums">
          {activeApp === 'editor' ? (
            <>
              <span>
                Ln {currentLineCol.line}, Col {currentLineCol.col}
              </span>
              <span aria-hidden="true">·</span>
              <span>{editor.insertMode ? 'OVR (Insert)' : 'INS'}</span>
              {editor.selEnd > editor.selStart && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{editor.selEnd - editor.selStart} selected</span>
                </>
              )}
            </>
          ) : activeApp === 'terminal' ? (
            <span>bash · tty0 · Ctrl+C / Tab / ↑↓ history</span>
          ) : activeApp === 'sheet' ? (
            <span>Cell {activeCell} · Formulas (=SUM(A1:A3))</span>
          ) : (
            <span className="tabular-nums">{notesText.length} chars</span>
          )}
        </div>
        <span className="hidden sm:inline">Physical keyboard input synced</span>
      </div>
    </div>
  );
}
