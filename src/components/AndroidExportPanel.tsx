import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { KeyboardSettings, MacroDef } from '../types/keyboard';
import { generateAndroidProjectFiles } from '../data/androidProjectTemplate';

interface AndroidExportPanelProps {
  settings: KeyboardSettings;
  macros: MacroDef[];
  onDownloadZip: () => void;
}

export function AndroidExportPanel({
  settings,
  macros,
  onDownloadZip,
}: AndroidExportPanelProps) {
  const files = generateAndroidProjectFiles(settings, macros);
  const [selectedPath, setSelectedPath] = useState(files[4].path); // PcKeyboardService.kt
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 px-5 py-4 dark:border-zinc-800">
        <div>
          <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
            Android System Keyboard Source (Kotlin IME)
          </h2>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Generated Android InputMethodService project synced to your current KeyDeck layout and macros.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-zinc-950 dark:hover:bg-amber-400 cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download KeyDeck-Android-IME.zip</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Project File Explorer */}
        <aside className="border-b lg:border-b-0 lg:border-r border-stone-200 bg-stone-50/70 p-3 lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div className="mb-2 px-2 text-[11px] font-semibold text-stone-500 dark:text-zinc-400">
            Project Files ({files.length})
          </div>
          <div className="space-y-1">
            {files.map((file) => {
              const active = file.path === activeFile.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-stone-900 shadow-xs border border-stone-200 dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700'
                      : 'text-stone-600 hover:bg-stone-100 dark:text-zinc-400 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold">
                      {shortName}
                    </div>
                    <div className="truncate text-[11px] opacity-75">
                      {file.summary}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-2 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="truncate font-mono text-xs text-stone-700 dark:text-zinc-300">
              {activeFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy File</span>
                </>
              )}
            </button>
          </div>
          <pre className="max-h-[520px] overflow-auto bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200 keydeck-scroll">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
