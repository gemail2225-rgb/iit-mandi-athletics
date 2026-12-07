import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  EventResultRow,
  InterIitEdition,
  InterIitMedalWinner,
  InterIitPerformance,
  InterIitSectionId,
  SiteLandingConfig,
} from '../../types/athletics';
import { sortInterIitEditionsDesc, validateInterIitInput } from '../../utils/athleticsLogic';
import {
  deleteInterIitEdition,
  importStarterTemplatesToFirestore,
  saveInterIitEdition,
  saveSiteLandingConfig,
} from '../../services/athleticsService';
import { MultiImageDropzone, SingleImageDropzone } from './ImageDropzone';
import { SmartMedalImporter } from './SmartMedalImporter';
import { AthleticsEventSelect } from './AthleticsEventSelect';
import {
  ALL_IITS,
  getInterIitEditionLabelForYear,
  getYearOptions,
  PERFORMANCE_POSITION_OPTIONS,
} from '../../utils/adminOptions';
import {
  INTER_IIT_SECTION_IDS,
  INTER_IIT_SECTION_LABELS,
  normalizeInterIitSectionOrder,
  reorderSectionList,
} from '../../utils/landingSections';

interface AdminInterIitManagerProps {
  editions: InterIitEdition[];
  isTemplateMode: boolean;
  landingConfig: SiteLandingConfig;
  onChanged: () => Promise<void>;
}

const DEFAULT_INTER_IIT_YEAR = new Date().getFullYear();

const EMPTY_EDITION: Omit<InterIitEdition, 'id'> = {
  editionNumber: getInterIitEditionLabelForYear(DEFAULT_INTER_IIT_YEAR),
  year: DEFAULT_INTER_IIT_YEAR,
  hostIit: ALL_IITS[0],
  gold: 0,
  silver: 0,
  bronze: 0,
  summary: '',
  memorableMoment: '',
  historicAchievement: '',
  contingentPhoto: '',
  photos: [],
  medalWinners: [],
  performances: [],
  published: true,
  isPlaceholder: false,
};

function countWinnersByMedal(winners: InterIitMedalWinner[]) {
  return winners.reduce(
    (acc, w) => {
      if (w.medal === 'Gold') acc.gold += 1;
      else if (w.medal === 'Silver') acc.silver += 1;
      else if (w.medal === 'Bronze') acc.bronze += 1;
      return acc;
    },
    { gold: 0, silver: 0, bronze: 0 }
  );
}

export function AdminInterIitManager({
  editions,
  isTemplateMode,
  landingConfig,
  onChanged,
}: AdminInterIitManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<InterIitEdition, 'id'>>(EMPTY_EDITION);
  const [showManualBuilders, setShowManualBuilders] = useState(true);
  const [winnerDraft, setWinnerDraft] = useState<InterIitMedalWinner>({
    athleteName: '',
    eventName: '',
    medal: 'Gold',
    mark: '',
  });
  const [perfDraft, setPerfDraft] = useState<InterIitPerformance>({
    eventName: '',
    athleteName: '',
    position: '1st',
    mark: '',
  });
  const [sectionOrder, setSectionOrder] = useState<InterIitSectionId[]>(() =>
    normalizeInterIitSectionOrder(landingConfig.interIitSectionOrder)
  );
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderMessage, setOrderMessage] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    rows: EventResultRow[];
    autoSyncCounts: boolean;
  }>({ rows: [], autoSyncCounts: true });
  const [importerResetToken, setImporterResetToken] = useState(0);

  useEffect(() => {
    setSectionOrder(normalizeInterIitSectionOrder(landingConfig.interIitSectionOrder));
  }, [landingConfig.interIitSectionOrder]);

  const savedOrderKey = normalizeInterIitSectionOrder(landingConfig.interIitSectionOrder).join(',');
  const orderChanged = sectionOrder.join(',') !== savedOrderKey;

  const handleMoveSection = (id: InterIitSectionId, direction: 'up' | 'down') => {
    setSectionOrder((prev) => reorderSectionList(prev, id, direction) as InterIitSectionId[]);
    setOrderMessage(null);
    setOrderError(null);
  };

  const handleSaveSectionOrder = async () => {
    setSavingOrder(true);
    setOrderMessage(null);
    setOrderError(null);
    try {
      await saveSiteLandingConfig({
        ...landingConfig,
        interIitSectionOrder: sectionOrder,
      });
      await onChanged();
      setOrderMessage('Inter IIT section order updated live.');
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Unable to save section order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const sorted = sortInterIitEditionsDesc(editions);

  const startEdit = (ed: InterIitEdition) => {
    setEditingId(isTemplateMode ? null : ed.id);
    setForm({
      editionNumber: ed.editionNumber,
      year: ed.year,
      hostIit: ed.hostIit,
      gold: ed.gold,
      silver: ed.silver,
      bronze: ed.bronze,
      summary: ed.summary,
      memorableMoment: ed.memorableMoment,
      historicAchievement: ed.historicAchievement,
      contingentPhoto: ed.contingentPhoto,
      photos: ed.photos ?? [],
      medalWinners: ed.medalWinners,
      performances: ed.performances,
      published: ed.published,
      isPlaceholder: false,
    });
    setErrors([]);
    setStatusMessage(null);
    setImporterResetToken((n) => n + 1);
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_EDITION);
    setErrors([]);
    setImporterResetToken((n) => n + 1);
  };

  const mergeRowsIntoEdition = (
    base: Omit<InterIitEdition, 'id'>,
    rows: EventResultRow[],
    autoSyncCounts: boolean,
    replaceExisting: boolean
  ): Omit<InterIitEdition, 'id'> => {
    const incomingWinners: InterIitMedalWinner[] = rows
      .filter((r) => r.medal !== 'None')
      .map((r) => ({
        athleteName: r.athleteName,
        eventName: r.eventName,
        medal: r.medal as 'Gold' | 'Silver' | 'Bronze',
        mark: r.mark,
      }));

    const incomingPerfs: InterIitPerformance[] = rows.map((r) => ({
      eventName: r.eventName,
      athleteName: r.athleteName,
      position: r.rank,
      mark: r.mark,
    }));

    const nextWinners = (
      replaceExisting ? incomingWinners : [...base.medalWinners, ...incomingWinners]
    ).slice(0, 40);
    const nextPerfs = (
      replaceExisting ? incomingPerfs : [...base.performances, ...incomingPerfs]
    ).slice(0, 50);

    const tally = countWinnersByMedal(nextWinners);
    return {
      ...base,
      medalWinners: nextWinners,
      performances: nextPerfs,
      ...(autoSyncCounts
        ? { gold: tally.gold, silver: tally.silver, bronze: tally.bronze }
        : {}),
    };
  };

  const handleSmartImport = ({
    rows,
    autoSyncCounts,
    replaceExisting,
  }: {
    rows: EventResultRow[];
    autoSyncCounts: boolean;
    replaceExisting: boolean;
  }) => {
    setForm((prev) => mergeRowsIntoEdition(prev, rows, autoSyncCounts, replaceExisting));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Automatically include any detected rows still sitting in the Quick Paste / Upload box
    const finalPayload =
      pendingImport.rows.length > 0
        ? mergeRowsIntoEdition(form, pendingImport.rows, pendingImport.autoSyncCounts, false)
        : form;

    const check = validateInterIitInput(finalPayload);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setBusy(true);
    setErrors([]);
    setStatusMessage(null);
    try {
      await saveInterIitEdition(finalPayload, editingId || undefined);
      await onChanged();
      setStatusMessage(
        editingId
          ? `Inter IIT edition updated (${finalPayload.medalWinners.length} medalists, ${finalPayload.performances.length} performances).`
          : `Inter IIT edition saved (${finalPayload.medalWinners.length} medalists, ${finalPayload.performances.length} performances).`
      );
      resetForm();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save Inter IIT edition.']);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    if (isTemplateMode) return;
    setBusy(true);
    try {
      await deleteInterIitEdition(id);
      await onChanged();
      setStatusMessage(`Deleted "${label}".`);
      if (editingId === id) resetForm();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to delete edition.']);
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const count = await importStarterTemplatesToFirestore('interIitEditions');
      await onChanged();
      setStatusMessage(`Imported ${count} Inter IIT timeline templates into Firestore.`);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Failed to import templates.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
        <div className="border border-[#26262A] bg-[#141416] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
              Inter IIT Sports Meet Legacy
            </p>
            <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#F8F7F4]">
              {editingId ? `Edit ${form.editionNumber || 'Edition'}` : 'Add Inter IIT Edition'}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 border border-[#26262A] hover:border-[#F59E0B] text-xs text-[#D4D4D8] hover:text-[#F59E0B] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {errors.length > 0 && (
          <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200 space-y-1">
            {errors.map((err, i) => (
              <p key={i}>{err}</p>
            ))}
          </div>
        )}
        {statusMessage && (
          <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-xs text-emerald-200">
            {statusMessage}
          </p>
        )}

        {/* STEP 1: Edition Overview */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] pb-2.5 border-b border-[#26262A]">
            01 · Edition Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ii-year" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Year *
              </label>
              <select
                id="ii-year"
                value={form.year}
                onChange={(e) => {
                  const nextYear = Number(e.target.value);
                  setForm({
                    ...form,
                    year: nextYear,
                    editionNumber: getInterIitEditionLabelForYear(nextYear),
                  });
                }}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4] font-mono"
              >
                {getYearOptions().map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ii-edition" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Edition (Auto-filled) *
              </label>
              <input
                id="ii-edition"
                type="text"
                required
                value={form.editionNumber}
                onChange={(e) => setForm({ ...form, editionNumber: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F59E0B] font-mono"
              />
            </div>

            <div>
              <label htmlFor="ii-host" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Host IIT *
              </label>
              <select
                id="ii-host"
                value={ALL_IITS.includes(form.hostIit) ? form.hostIit : ALL_IITS[0]}
                onChange={(e) => setForm({ ...form, hostIit: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
              >
                {ALL_IITS.map((iit) => (
                  <option key={iit} value={iit}>
                    {iit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ii-summary" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Campaign Summary *
            </label>
            <textarea
              id="ii-summary"
              rows={2}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ii-moment" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Memorable Moment
              </label>
              <textarea
                id="ii-moment"
                rows={2}
                value={form.memorableMoment}
                onChange={(e) => setForm({ ...form, memorableMoment: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
              />
            </div>
            <div>
              <label htmlFor="ii-historic" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Historic Achievement (optional)
              </label>
              <textarea
                id="ii-historic"
                rows={2}
                value={form.historicAchievement}
                onChange={(e) => setForm({ ...form, historicAchievement: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
              />
            </div>
          </div>
          <p className="text-[11px] text-[#71717A]">
            Any optional field, photo, or section left blank is automatically hidden on the public
            page for that year.
          </p>
        </section>

        {/* STEP 2: Medals & Performances (Quick Paste + Auto-Tally) */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#26262A]">
            <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
              02 · Medals &amp; Performances ({form.medalWinners.length} medalists · {form.performances.length} total)
            </h3>
            {form.medalWinners.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const t = countWinnersByMedal(form.medalWinners);
                  setForm((p) => ({ ...p, gold: t.gold, silver: t.silver, bronze: t.bronze }));
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync Tally from Winners</span>
              </button>
            )}
          </div>

          <SmartMedalImporter
            mode="inter-iit"
            existingCount={form.performances.length || form.medalWinners.length}
            resetToken={importerResetToken}
            onPendingChange={setPendingImport}
            onApply={handleSmartImport}
          />

          {/* Gold / Silver / Bronze Steppers */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'ii-gold', label: 'Gold', field: 'gold' as const, accent: 'text-[#F59E0B] border-[#F59E0B]/40' },
              { id: 'ii-silver', label: 'Silver', field: 'silver' as const, accent: 'text-[#E4E4E7] border-[#3F3F46]' },
              { id: 'ii-bronze', label: 'Bronze', field: 'bronze' as const, accent: 'text-[#D97706] border-[#92400E]/60' },
            ].map((item) => (
              <div key={item.id} className={`bg-[#0A0A0B] border ${item.accent} p-3`}>
                <label htmlFor={item.id} className="block text-[11px] font-mono uppercase tracking-wider mb-1.5">
                  {item.label}
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${item.label}`}
                    onClick={() =>
                      setForm((p) => ({ ...p, [item.field]: Math.max(0, p[item.field] - 1) }))
                    }
                    className="w-7 h-8 bg-[#141416] border border-[#26262A] hover:border-[#F59E0B] text-sm font-mono text-[#F8F7F4] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    id={item.id}
                    type="number"
                    min={0}
                    max={100}
                    value={form[item.field]}
                    onChange={(e) =>
                      setForm({ ...form, [item.field]: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full bg-[#141416] border border-[#26262A] h-8 text-center text-sm font-mono font-bold text-[#F8F7F4]"
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${item.label}`}
                    onClick={() =>
                      setForm((p) => ({ ...p, [item.field]: Math.min(100, p[item.field] + 1) }))
                    }
                    className="w-7 h-8 bg-[#141416] border border-[#26262A] hover:border-[#F59E0B] text-sm font-mono text-[#F8F7F4] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Saved Medal Winners List */}
          {form.medalWinners.length > 0 && (
            <div className="border border-[#26262A] bg-[#0A0A0B]">
              <div className="px-3 py-2 border-b border-[#26262A] flex items-center justify-between text-[11px] font-mono text-[#F59E0B]">
                <span>Individual Medal Winners ({form.medalWinners.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, medalWinners: [], gold: 0, silver: 0, bronze: 0 }))
                  }
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  Clear Winners
                </button>
              </div>
              <ul className="divide-y divide-[#1E1E22] text-xs max-h-48 overflow-y-auto">
                {form.medalWinners.map((w, i) => (
                  <li key={i} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="truncate">
                      <strong className="text-[#F59E0B]">{w.medal}</strong> · {w.athleteName} — {w.eventName}{' '}
                      <span className="font-mono text-[#A1A1AA]">({w.mark || '—'})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = form.medalWinners.filter((_, idx) => idx !== i);
                        const t = countWinnersByMedal(next);
                        setForm((p) => ({
                          ...p,
                          medalWinners: next,
                          gold: t.gold,
                          silver: t.silver,
                          bronze: t.bronze,
                        }));
                      }}
                      className="text-red-400 hover:text-red-300 shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Saved Performances List */}
          {form.performances.length > 0 && (
            <div className="border border-[#26262A] bg-[#0A0A0B]">
              <div className="px-3 py-2 border-b border-[#26262A] flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
                <span>Event-Wise Performances ({form.performances.length})</span>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, performances: [] }))}
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <ul className="divide-y divide-[#1E1E22] text-xs max-h-48 overflow-y-auto">
                {form.performances.map((perf, i) => (
                  <li key={i} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="truncate text-[#D4D4D8]">
                      <strong>{perf.eventName}</strong> · {perf.athleteName} · {perf.position}{' '}
                      <span className="font-mono text-[#A1A1AA]">({perf.mark || '—'})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          performances: p.performances.filter((_, idx) => idx !== i),
                        }))
                      }
                      className="text-red-400 hover:text-red-300 shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Manual Single-Row Entry with Men/Women Event Dropdowns */}
          <div className="border-t border-[#26262A] pt-3 space-y-3">
            <button
              type="button"
              onClick={() => setShowManualBuilders((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F59E0B] hover:text-[#FBBF24] cursor-pointer"
            >
              {showManualBuilders ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>Add Individual Medalist or Performance (Event Dropdown)</span>
            </button>

            {showManualBuilders && (
              <div className="space-y-4">
                {/* Individual Medal Winner Row */}
                <div className="border border-[#26262A] bg-[#0F0F12] p-3.5 space-y-2.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#F59E0B]">
                    Add Individual Medal Winner
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <AthleticsEventSelect
                      ariaLabel="Select medal winner event (Men or Women)"
                      placeholder="Select Event (e.g., 1500m Men / Women)…"
                      value={winnerDraft.eventName}
                      onChange={(eventName) => setWinnerDraft({ ...winnerDraft, eventName })}
                    />
                    <input
                      type="text"
                      aria-label="Medal winner athlete name"
                      placeholder="Athlete Name"
                      value={winnerDraft.athleteName}
                      onChange={(e) =>
                        setWinnerDraft({ ...winnerDraft, athleteName: e.target.value })
                      }
                      className="bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                    />
                    <input
                      type="text"
                      aria-label="Medal winner timing or distance"
                      placeholder="Timing / Distance (optional, e.g., 4:02.1s)"
                      value={winnerDraft.mark}
                      onChange={(e) => setWinnerDraft({ ...winnerDraft, mark: e.target.value })}
                      className="bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                    />
                    <div className="flex gap-1.5">
                      <select
                        aria-label="Medal type"
                        value={winnerDraft.medal}
                        onChange={(e) =>
                          setWinnerDraft({
                            ...winnerDraft,
                            medal: e.target.value as InterIitMedalWinner['medal'],
                          })
                        }
                        className="flex-1 bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2 py-1.5 text-xs text-[#F8F7F4]"
                      >
                        <option value="Gold">Gold Medal</option>
                        <option value="Silver">Silver Medal</option>
                        <option value="Bronze">Bronze Medal</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!winnerDraft.athleteName.trim() || !winnerDraft.eventName.trim()) return;
                          const cleanWinner: InterIitMedalWinner = {
                            athleteName: winnerDraft.athleteName.trim(),
                            eventName: winnerDraft.eventName.trim(),
                            medal: winnerDraft.medal,
                            mark: winnerDraft.mark.trim(),
                          };
                          const next = [...form.medalWinners, cleanWinner].slice(0, 40);
                          const t = countWinnersByMedal(next);
                          const matchingPos =
                            cleanWinner.medal === 'Gold'
                              ? '1st'
                              : cleanWinner.medal === 'Silver'
                                ? '2nd'
                                : '3rd';
                          setForm((p) => ({
                            ...p,
                            medalWinners: next,
                            performances: [
                              ...p.performances,
                              {
                                eventName: cleanWinner.eventName,
                                athleteName: cleanWinner.athleteName,
                                position: matchingPos,
                                mark: cleanWinner.mark || '—',
                              },
                            ].slice(0, 50),
                            gold: t.gold,
                            silver: t.silver,
                            bronze: t.bronze,
                          }));
                          setWinnerDraft({ athleteName: '', eventName: '', medal: 'Gold', mark: '' });
                        }}
                        className="px-3.5 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Add Winner
                      </button>
                    </div>
                  </div>
                </div>

                {/* Event-Wise Performance Row */}
                <div className="border border-[#26262A] bg-[#0F0F12] p-3.5 space-y-2.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    Add Event-Wise Performance (Finalists / 4th Place / All Results)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <AthleticsEventSelect
                      ariaLabel="Select performance event (Men or Women)"
                      placeholder="Select Event (e.g., 1500m Men / Women)…"
                      value={perfDraft.eventName}
                      onChange={(eventName) => setPerfDraft({ ...perfDraft, eventName })}
                    />
                    <input
                      type="text"
                      aria-label="Performance athlete or squad name"
                      placeholder="Athlete / Squad Name"
                      value={perfDraft.athleteName}
                      onChange={(e) => setPerfDraft({ ...perfDraft, athleteName: e.target.value })}
                      className="bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                    />
                    <select
                      aria-label="Performance position"
                      value={
                        PERFORMANCE_POSITION_OPTIONS.includes(perfDraft.position)
                          ? perfDraft.position
                          : '4th'
                      }
                      onChange={(e) => setPerfDraft({ ...perfDraft, position: e.target.value })}
                      className="bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                    >
                      {PERFORMANCE_POSITION_OPTIONS.map((pos) => (
                        <option key={pos} value={pos}>
                          Position: {pos}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        aria-label="Performance timing or distance"
                        placeholder="Mark (e.g., 11.42s / 6.30m)"
                        value={perfDraft.mark}
                        onChange={(e) => setPerfDraft({ ...perfDraft, mark: e.target.value })}
                        className="flex-1 bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!perfDraft.eventName.trim() || !perfDraft.athleteName.trim()) return;
                          setForm((p) => ({
                            ...p,
                            performances: [
                              ...p.performances,
                              {
                                eventName: perfDraft.eventName.trim(),
                                athleteName: perfDraft.athleteName.trim(),
                                position: perfDraft.position.trim() || 'Finalist',
                                mark: perfDraft.mark.trim() || '—',
                              },
                            ].slice(0, 50),
                          }));
                          setPerfDraft({ eventName: '', athleteName: '', position: '4th', mark: '' });
                        }}
                        className="px-3.5 py-1.5 bg-[#26262A] hover:bg-[#D97706] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Add Row
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* STEP 3: Photos & Publish */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-5">
          <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] pb-2.5 border-b border-[#26262A]">
            03 · Photos &amp; Publish
          </h3>

          <SingleImageDropzone
            label="Main Contingent Cover Photo (optional)"
            value={form.contingentPhoto}
            onChange={(nextUrl) => setForm((prev) => ({ ...prev, contingentPhoto: nextUrl }))}
          />

          <div className="pt-2 border-t border-[#26262A]">
            <MultiImageDropzone
              label="More Inter IIT Photos (Gallery)"
              photos={form.photos ?? []}
              coverImage={form.contingentPhoto}
              maxCount={15}
              onChange={(nextPhotos) => setForm((prev) => ({ ...prev, photos: nextPhotos }))}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#26262A]">
            <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              <span>Publish publicly on Inter IIT timeline</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? 'Saving…' : editingId ? 'Update Edition' : 'Save Edition'}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Right Column: Section Order + Editions List */}
      <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
        {/* Rearrange Inter IIT Page Sections */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Public Page Layout
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase tracking-wide text-[#F8F7F4]">
                Rearrange Inter IIT Sections
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSectionOrder([...INTER_IIT_SECTION_IDS]);
                setOrderMessage(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#26262A] hover:border-[#F59E0B] text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Default</span>
            </button>
          </div>

          <p className="text-xs text-[#A1A1AA]">
            Move sections up or down to choose what visitors see first below the Inter IIT edition
            overview.
          </p>

          {orderError && (
            <p role="alert" className="border border-red-500/40 bg-red-950/30 p-2.5 text-xs text-red-200">
              {orderError}
            </p>
          )}
          {orderMessage && (
            <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-2.5 text-xs text-emerald-200">
              {orderMessage}
            </p>
          )}

          <ol className="space-y-2">
            {sectionOrder.map((secId, index) => {
              const info = INTER_IIT_SECTION_LABELS[secId];
              return (
                <li
                  key={secId}
                  className="border border-[#26262A] bg-[#0A0A0B] px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F8F7F4] truncate">
                      <span className="font-mono text-[#F59E0B] mr-2">0{index + 1}.</span>
                      {info.title}
                    </p>
                    <p className="text-[11px] text-[#71717A] truncate mt-0.5">{info.description}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveSection(secId, 'up')}
                      aria-label={`Move ${info.title} up`}
                      className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sectionOrder.length - 1}
                      onClick={() => handleMoveSection(secId, 'down')}
                      aria-label={`Move ${info.title} down`}
                      className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          <button
            type="button"
            disabled={savingOrder || !orderChanged}
            onClick={() => void handleSaveSectionOrder()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-45 text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {savingOrder
                ? 'Saving Order…'
                : orderChanged
                  ? 'Save Section Order'
                  : 'Order Saved'}
            </span>
          </button>
        </section>

        {/* Editions List */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
            <div>
              <h2 className="font-athletic text-2xl font-bold uppercase tracking-wide text-[#F8F7F4]">
                Inter IIT Editions ({sorted.length})
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                {isTemplateMode ? 'Local timeline templates active.' : 'Live Firestore editions.'}
              </p>
            </div>
            {isTemplateMode && (
              <button
                type="button"
                disabled={busy}
                onClick={handleImport}
                className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0A0A0B] text-xs font-semibold cursor-pointer"
              >
                Import Templates
              </button>
            )}
          </div>

          <div className="divide-y divide-[#26262A]">
            {sorted.map((ed) => (
              <div
                key={ed.id}
                className={`py-4 flex items-start justify-between gap-3 ${
                  editingId === ed.id ? 'bg-[#0A0A0B]/70 -mx-2 px-2 border-l-2 border-[#F59E0B]' : ''
                }`}
              >
                <div>
                  <p className="text-xs font-mono text-[#F59E0B]">
                    {ed.year} · {ed.editionNumber}
                  </p>
                  <p className="text-sm font-semibold text-[#F8F7F4] mt-0.5">{ed.hostIit}</p>
                  <p className="text-xs font-mono tabular-nums text-[#A1A1AA] mt-0.5">
                    {ed.gold}G · {ed.silver}S · {ed.bronze}B · {ed.medalWinners.length} winners
                    {(ed.photos?.length ?? 0) > 0 && ` · ${(ed.photos?.length ?? 0) + (ed.contingentPhoto ? 1 : 0)} photos`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(ed)}
                    aria-label={`Edit "${ed.editionNumber}"`}
                    className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {!isTemplateMode && (
                    <button
                      type="button"
                      onClick={() => handleDelete(ed.id, ed.editionNumber)}
                      aria-label={`Delete "${ed.editionNumber}"`}
                      className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}
