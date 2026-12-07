import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, FileText, FileUp, Plus, Sparkles, X } from 'lucide-react';
import type { EventResultRow } from '../../types/athletics';
import {
  buildFallbackRowFromLine,
  parseMedalsAndResultsText,
  recalculateMedalCounts,
  type MedalType,
} from '../../utils/medalTextParser';
import { ALL_GENDERED_ATHLETICS_EVENTS } from '../../utils/adminOptions';

interface SmartMedalImporterProps {
  mode: 'event' | 'inter-iit';
  existingCount: number;
  resetToken?: number;
  onPendingChange?: (payload: { rows: EventResultRow[]; autoSyncCounts: boolean }) => void;
  onApply: (payload: {
    rows: EventResultRow[];
    autoSyncCounts: boolean;
    replaceExisting: boolean;
  }) => void;
}

const SAMPLE_TEXT = `Gold:
100m Sprint - Rahul Sharma - 11.18s
4x100m Relay - IIT Mandi Men - 43.60s

Silver:
Long Jump - Priya Verma - 5.42m

Bronze:
Shot Put - Rohit Kumar - 12.35m
High Jump | Karan Patel | 1.80m | 4th`;

export function SmartMedalImporter({
  mode,
  existingCount,
  resetToken = 0,
  onPendingChange,
  onApply,
}: SmartMedalImporterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [rawText, setRawText] = useState('');
  const [extraRows, setExtraRows] = useState<EventResultRow[]>([]);
  const [edits, setEdits] = useState<Record<number, Partial<EventResultRow>>>({});
  const [dismissedIndices, setDismissedIndices] = useState<Set<number>>(new Set());
  const [autoSyncCounts, setAutoSyncCounts] = useState(true);
  const [draggingFile, setDraggingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [includedSkipped, setIncludedSkipped] = useState(false);

  const parsed = useMemo(() => parseMedalsAndResultsText(rawText), [rawText]);

  const combinedBaseRows = useMemo(
    () => [...parsed.rows, ...extraRows],
    [parsed.rows, extraRows]
  );

  const activeRows = useMemo(() => {
    return combinedBaseRows
      .map((baseRow, idx) => {
        const patch = edits[idx];
        const merged: EventResultRow = patch ? { ...baseRow, ...patch } : baseRow;
        if (patch?.medal) {
          merged.rank =
            patch.medal === 'Gold'
              ? '1st'
              : patch.medal === 'Silver'
                ? '2nd'
                : patch.medal === 'Bronze'
                  ? '3rd'
                  : merged.rank === '1st' || merged.rank === '2nd' || merged.rank === '3rd'
                    ? 'Finalist'
                    : merged.rank;
        }
        return { row: merged, idx };
      })
      .filter(({ idx }) => !dismissedIndices.has(idx));
  }, [combinedBaseRows, edits, dismissedIndices]);

  const previewTally = useMemo(
    () => recalculateMedalCounts(activeRows.map((x) => x.row)),
    [activeRows]
  );

  // Keep parent form aware of any un-applied pending rows so clicking "Save Edition/Event" never drops them.
  useEffect(() => {
    onPendingChange?.({
      rows: activeRows.map((x) => x.row),
      autoSyncCounts,
    });
  }, [activeRows, autoSyncCounts, onPendingChange]);

  // Clear local box when parent form resets or saves
  useEffect(() => {
    if (resetToken === 0) return;
    setRawText('');
    setExtraRows([]);
    setEdits({});
    setDismissedIndices(new Set());
    setFileError(null);
    setIncludedSkipped(false);
  }, [resetToken]);

  const handleTextChange = (next: string) => {
    setRawText(next);
    setExtraRows([]);
    setEdits({});
    setDismissedIndices(new Set());
    setFileError(null);
    setAppliedBanner(null);
    setIncludedSkipped(false);
  };

  const handleTextFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    if (!/\.(txt|csv|tsv|md)$/i.test(file.name) && !file.type.startsWith('text/')) {
      setFileError('Please upload a .txt or .csv file containing your medals or results list.');
      return;
    }
    try {
      const content = await file.text();
      handleTextChange(content);
    } catch {
      setFileError('Could not read the uploaded text file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleIncludeSkippedLines = () => {
    if (parsed.skippedLines.length === 0) return;
    const recovered = parsed.skippedLines.map((line) => buildFallbackRowFromLine(line, 'None'));
    setExtraRows(recovered);
    setIncludedSkipped(true);
  };

  const triggerApply = (replaceExisting: boolean) => {
    if (activeRows.length === 0) return;
    const rows = activeRows.map((item) => item.row);
    onApply({ rows, autoSyncCounts, replaceExisting });
    setAppliedBanner(
      `Added ${rows.length} result${rows.length === 1 ? '' : 's'} (${previewTally.gold}G · ${previewTally.silver}S · ${previewTally.bronze}B). Click ${mode === 'inter-iit' ? 'Update / Save Edition' : 'Save Competition'} below to publish live.`
    );
    setRawText('');
    setExtraRows([]);
    setEdits({});
    setDismissedIndices(new Set());
    setIncludedSkipped(false);
  };

  const remainingSkipped = includedSkipped ? [] : parsed.skippedLines;

  return (
    <div className="border border-[#F59E0B]/35 bg-[#0F0F12] p-4 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Quick Paste or Upload Results Text</span>
          </p>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Paste any list, WhatsApp notes, or drop a <code className="text-[#D4D4D8]">.txt</code>/<code className="text-[#D4D4D8]">.csv</code> file. Names, events, medals, and positions (like 4th) are organized automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleTextChange(SAMPLE_TEXT)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#26262A] hover:border-[#F59E0B] text-[11px] font-mono text-[#D4D4D8] hover:text-[#F59E0B] cursor-pointer"
          >
            <FileText className="w-3 h-3" />
            <span>Try Example</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#26262A] hover:bg-[#D97706] text-[11px] font-mono text-white cursor-pointer"
          >
            <FileUp className="w-3 h-3" />
            <span>Upload .txt / .csv</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.tsv,text/plain,text/csv"
            onChange={(e) => void handleTextFile(e.target.files?.[0])}
            className="sr-only"
          />
        </div>
      </div>

      {/* Paste / Drop textarea */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!draggingFile) setDraggingFile(true);
        }}
        onDragLeave={() => setDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDraggingFile(false);
          const file = e.dataTransfer.files?.[0];
          if (file) {
            void handleTextFile(file);
          }
        }}
        className={`transition-colors ${draggingFile ? 'ring-1 ring-[#F59E0B]' : ''}`}
      >
        <textarea
          rows={4}
          aria-label="Paste medals and results text"
          placeholder={
            'Paste any format, one result per line:\n100m - Rahul Sharma - 11.20s - Gold\nPriya Verma 1500m Silver\nAman Kumar - 800m - 4th position\nOr drop a .txt / .csv file right here...'
          }
          value={rawText}
          onChange={(e) => handleTextChange(e.target.value)}
          className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2.5 text-xs font-mono text-[#F8F7F4] placeholder:text-[#52525B]"
        />
      </div>

      {fileError && (
        <p role="alert" className="text-xs text-red-300 border border-red-500/40 bg-red-950/30 px-3 py-2">
          {fileError}
        </p>
      )}

      {appliedBanner && (
        <p role="status" className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{appliedBanner}</span>
        </p>
      )}

      {/* Skipped / Unrecognized Lines Recovery Box */}
      {remainingSkipped.length > 0 && (
        <div
          role="status"
          className="border border-amber-500/40 bg-amber-950/25 p-3 space-y-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-amber-200 font-medium">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#F59E0B]" />
              <span>
                {remainingSkipped.length} line{remainingSkipped.length === 1 ? ' was' : 's were'} not
                auto-matched (missing event or medal word):
              </span>
            </p>
            <button
              type="button"
              onClick={handleIncludeSkippedLines}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#D97706] hover:bg-[#B45309] text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Include Anyway</span>
            </button>
          </div>
          <ul className="text-[11px] font-mono text-[#D4D4D8] space-y-0.5 max-h-24 overflow-y-auto pl-5 list-disc">
            {remainingSkipped.map((line, i) => (
              <li key={i} className="truncate">
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Live Editable Preview Table */}
      {activeRows.length > 0 && (
        <div className="border border-[#26262A] bg-[#0A0A0B] p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#26262A]">
            <p className="text-xs font-mono text-[#F8F7F4]">
              Detected <strong className="text-[#F59E0B]">{activeRows.length}</strong> results:{' '}
              <span className="text-[#F59E0B]">{previewTally.gold} Gold</span> ·{' '}
              <span className="text-[#D4D4D8]">{previewTally.silver} Silver</span> ·{' '}
              <span className="text-[#D97706]">{previewTally.bronze} Bronze</span>
            </p>
            <span className="text-[11px] text-emerald-300 font-mono">
              Auto-included on Save
            </span>
          </div>

          <div className="overflow-x-auto max-h-56 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] font-mono uppercase text-[#71717A] border-b border-[#26262A]">
                <tr>
                  <th className="py-1.5 pr-2">Event</th>
                  <th className="py-1.5 pr-2">Athlete Name</th>
                  <th className="py-1.5 pr-2">Mark</th>
                  <th className="py-1.5 pr-2">Medal / Pos</th>
                  <th className="py-1.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E1E22]">
                {activeRows.map(({ row, idx }) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        list="athletics-men-women-events-list"
                        aria-label={`Event for row ${idx + 1}`}
                        value={row.eventName}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [idx]: { ...prev[idx], eventName: e.target.value },
                          }))
                        }
                        className="w-full min-w-[115px] bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-1.5 py-1 text-xs text-[#F8F7F4]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        aria-label={`Athlete name for row ${idx + 1}`}
                        value={row.athleteName}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [idx]: { ...prev[idx], athleteName: e.target.value },
                          }))
                        }
                        className="w-full min-w-[110px] bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-1.5 py-1 text-xs text-[#D4D4D8]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="text"
                        aria-label={`Mark for row ${idx + 1}`}
                        value={row.mark}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [idx]: { ...prev[idx], mark: e.target.value },
                          }))
                        }
                        className="w-20 bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-1.5 py-1 text-xs font-mono text-[#A1A1AA]"
                      />
                    </td>
                    <td className="py-1.5 pr-2">
                      <select
                        aria-label={`Medal for ${row.athleteName}`}
                        value={row.medal}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [idx]: { ...prev[idx], medal: e.target.value as MedalType },
                          }))
                        }
                        className="bg-[#141416] border border-[#26262A] px-1.5 py-1 text-[11px] text-[#F8F7F4]"
                      >
                        <option value="Gold">Gold (1st)</option>
                        <option value="Silver">Silver (2nd)</option>
                        <option value="Bronze">Bronze (3rd)</option>
                        <option value="None">None ({row.rank})</option>
                      </select>
                    </td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDismissedIndices((prev) => {
                            const next = new Set(prev);
                            next.add(idx);
                            return next;
                          })
                        }
                        aria-label={`Remove ${row.athleteName} from preview`}
                        className="p-1 text-[#71717A] hover:text-red-400 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <datalist id="athletics-men-women-events-list">
              {ALL_GENDERED_ATHLETICS_EVENTS.map((evt) => (
                <option key={evt} value={evt} />
              ))}
            </datalist>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#26262A]">
            <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={autoSyncCounts}
                onChange={(e) => setAutoSyncCounts(e.target.checked)}
              />
              <span>
                {mode === 'event'
                  ? 'Auto-update Gold/Silver/Bronze counts & Participating Athletes'
                  : 'Auto-update Gold/Silver/Bronze counts & Medal Winners'}
              </span>
            </label>

            <div className="flex items-center gap-2">
              {existingCount > 0 && (
                <button
                  type="button"
                  onClick={() => triggerApply(true)}
                  className="px-3 py-1.5 border border-[#3F3F46] hover:border-[#F59E0B] text-xs font-semibold text-[#D4D4D8] hover:text-[#F59E0B] cursor-pointer"
                >
                  Replace Existing
                </button>
              )}
              <button
                type="button"
                onClick={() => triggerApply(false)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Add {activeRows.length} Results</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
