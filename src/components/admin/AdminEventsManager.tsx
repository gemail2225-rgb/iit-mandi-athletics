import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { AthleticsEvent, CompetitionType, EventResultRow } from '../../types/athletics';
import { validateEventInput } from '../../utils/athleticsLogic';
import {
  extractParticipantsFromResults,
  mergeUniqueParticipants,
  recalculateMedalCounts,
} from '../../utils/medalTextParser';
import {
  deleteAthleticsEvent,
  importStarterTemplatesToFirestore,
  saveAthleticsEvent,
} from '../../services/athleticsService';
import { MediaImage } from '../MediaImage';
import { MultiImageDropzone, SingleImageDropzone } from './ImageDropzone';
import { SmartMedalImporter } from './SmartMedalImporter';
import { AdminDateRangePicker } from './AdminDatePicker';
import { AthleticsEventSelect } from './AthleticsEventSelect';
import {
  ALL_IITS,
  CAMPUS_VENUES,
  formatEventDateRange,
  getTodayIsoDate,
  parseLabelToIsoDates,
} from '../../utils/adminOptions';

interface AdminEventsManagerProps {
  events: AthleticsEvent[];
  isTemplateMode: boolean;
  onChanged: () => Promise<void>;
}

const PRESET_PHOTOS: { label: string; url: string }[] = [];

const VENUE_PRESET_OPTIONS = [
  ...CAMPUS_VENUES,
  ...ALL_IITS.filter((iit) => iit !== 'IIT Mandi').map((iit) => `${iit} Athletics Track`),
];

function createEmptyEvent(): {
  event: Omit<AthleticsEvent, 'id'>;
  startIso: string;
  endIso: string;
} {
  const today = getTodayIsoDate();
  const formatted = formatEventDateRange(today);
  return {
    startIso: today,
    endIso: '',
    event: {
      name: '',
      type: 'inter-college',
      year: formatted.year,
      date: formatted.label,
      venue: CAMPUS_VENUES[0],
      description: '',
      coverImage: '',
      medalsGold: 0,
      medalsSilver: 0,
      medalsBronze: 0,
      participants: [],
      results: [],
      photos: [],
      published: true,
      isPlaceholder: false,
    },
  };
}

export function AdminEventsManager({
  events,
  isTemplateMode,
  onChanged,
}: AdminEventsManagerProps) {
  const initial = useMemo(() => createEmptyEvent(), []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AthleticsEvent, 'id'>>(initial.event);
  const [startIso, setStartIso] = useState(initial.startIso);
  const [endIso, setEndIso] = useState(initial.endIso);
  const [customVenueMode, setCustomVenueMode] = useState(false);
  const [participantsText, setParticipantsText] = useState('');
  const [showManualRow, setShowManualRow] = useState(false);
  const [resultDraft, setResultDraft] = useState<EventResultRow>({
    eventName: '',
    athleteName: '',
    rank: '1st',
    mark: '',
    medal: 'Gold',
  });
  const [listFilter, setListFilter] = useState<'all' | 'inter-college' | 'intra-college'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    rows: EventResultRow[];
    autoSyncCounts: boolean;
  }>({ rows: [], autoSyncCounts: true });
  const [importerResetToken, setImporterResetToken] = useState(0);

  const startEdit = (evt: AthleticsEvent) => {
    setEditingId(isTemplateMode ? null : evt.id);
    const parsedDates = parseLabelToIsoDates(evt.date, evt.year);
    setStartIso(parsedDates.startIso);
    setEndIso(parsedDates.endIso);
    setCustomVenueMode(!VENUE_PRESET_OPTIONS.includes(evt.venue));
    setForm({
      name: evt.name,
      type: evt.type === 'upcoming' ? 'inter-college' : evt.type,
      year: evt.year,
      date: evt.date,
      venue: evt.venue,
      description: evt.description,
      coverImage: evt.coverImage,
      medalsGold: evt.medalsGold,
      medalsSilver: evt.medalsSilver,
      medalsBronze: evt.medalsBronze,
      participants: evt.participants,
      results: evt.results,
      photos: evt.photos,
      published: evt.published,
      isPlaceholder: false,
    });
    setParticipantsText(evt.participants.join('\n'));
    setErrors([]);
    setStatusMessage(null);
    setImporterResetToken((n) => n + 1);
  };

  const resetForm = () => {
    const fresh = createEmptyEvent();
    setEditingId(null);
    setForm(fresh.event);
    setStartIso(fresh.startIso);
    setEndIso(fresh.endIso);
    setCustomVenueMode(false);
    setParticipantsText('');
    setErrors([]);
    setImporterResetToken((n) => n + 1);
  };

  const syncTalliesFromRows = (rows: EventResultRow[]) => {
    const tally = recalculateMedalCounts(rows);
    setForm((prev) => ({
      ...prev,
      medalsGold: tally.gold,
      medalsSilver: tally.silver,
      medalsBronze: tally.bronze,
    }));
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
    const combinedResults = (replaceExisting ? rows : [...form.results, ...rows]).slice(0, 60);
    const tally = recalculateMedalCounts(combinedResults);

    setForm((prev) => ({
      ...prev,
      results: combinedResults,
      ...(autoSyncCounts
        ? {
            medalsGold: tally.gold,
            medalsSilver: tally.silver,
            medalsBronze: tally.bronze,
          }
        : {}),
    }));

    if (autoSyncCounts) {
      const existingList = replaceExisting
        ? []
        : participantsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
      const merged = mergeUniqueParticipants(
        existingList,
        extractParticipantsFromResults(combinedResults)
      );
      setParticipantsText(merged.join('\n'));
    }
  };

  const addResultRow = () => {
    if (!resultDraft.eventName.trim() || !resultDraft.athleteName.trim()) return;
    const nextResults = [...form.results, { ...resultDraft }].slice(0, 60);
    const tally = recalculateMedalCounts(nextResults);
    setForm((prev) => ({
      ...prev,
      results: nextResults,
      medalsGold: tally.gold,
      medalsSilver: tally.silver,
      medalsBronze: tally.bronze,
    }));
    const existingList = participantsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    setParticipantsText(
      mergeUniqueParticipants(existingList, [resultDraft.athleteName]).join('\n')
    );
    setResultDraft({ eventName: '', athleteName: '', rank: '1st', mark: '', medal: 'Gold' });
  };

  const updateRowMedal = (index: number, medal: EventResultRow['medal']) => {
    const nextResults = form.results.map((r, idx) =>
      idx === index
        ? {
            ...r,
            medal,
            rank:
              medal === 'Gold'
                ? '1st'
                : medal === 'Silver'
                  ? '2nd'
                  : medal === 'Bronze'
                    ? '3rd'
                    : r.rank,
          }
        : r
    );
    const tally = recalculateMedalCounts(nextResults);
    setForm((prev) => ({
      ...prev,
      results: nextResults,
      medalsGold: tally.gold,
      medalsSilver: tally.silver,
      medalsBronze: tally.bronze,
    }));
  };

  const removeResultRow = (index: number) => {
    const nextResults = form.results.filter((_, idx) => idx !== index);
    const tally = recalculateMedalCounts(nextResults);
    setForm((prev) => ({
      ...prev,
      results: nextResults,
      medalsGold: tally.gold,
      medalsSilver: tally.silver,
      medalsBronze: tally.bronze,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mergedResults =
      pendingImport.rows.length > 0
        ? [...form.results, ...pendingImport.rows].slice(0, 60)
        : form.results;
    const syncedTally =
      pendingImport.rows.length > 0 && pendingImport.autoSyncCounts
        ? recalculateMedalCounts(mergedResults)
        : null;
    const baseParticipants = participantsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedParticipants =
      pendingImport.rows.length > 0 && pendingImport.autoSyncCounts
        ? mergeUniqueParticipants(baseParticipants, extractParticipantsFromResults(mergedResults))
        : baseParticipants;

    const payload: Omit<AthleticsEvent, 'id'> = {
      ...form,
      results: mergedResults,
      participants: mergedParticipants,
      ...(syncedTally
        ? {
            medalsGold: syncedTally.gold,
            medalsSilver: syncedTally.silver,
            medalsBronze: syncedTally.bronze,
          }
        : {}),
    };
    const check = validateEventInput(payload);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setBusy(true);
    setErrors([]);
    setStatusMessage(null);
    try {
      await saveAthleticsEvent(payload, editingId || undefined);
      await onChanged();
      setStatusMessage(
        editingId
          ? 'Achievement & meet details updated.'
          : 'Achievement & competition photos published to Achievements.'
      );
      resetForm();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save competition.']);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (isTemplateMode) return;
    setBusy(true);
    try {
      await deleteAthleticsEvent(id);
      await onChanged();
      setStatusMessage(`Deleted "${name}".`);
      if (editingId === id) resetForm();
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to delete entry.']);
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const count = await importStarterTemplatesToFirestore('events');
      await onChanged();
      setStatusMessage(`Imported ${count} starter inter/intra-college entries into Firestore.`);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Failed to import starter templates.']);
    } finally {
      setBusy(false);
    }
  };

  const visibleEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events
      .filter((e) => e.type !== 'upcoming')
      .filter((e) => (listFilter === 'all' ? true : e.type === listFilter))
      .filter((e) =>
        q
          ? e.name.toLowerCase().includes(q) ||
            e.venue.toLowerCase().includes(q) ||
            String(e.year).includes(q)
          : true
      );
  }, [events, listFilter, searchQuery]);

  const totalMedals = form.medalsGold + form.medalsSilver + form.medalsBronze;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
        {/* Form Header */}
        <div className="border border-[#26262A] bg-[#141416] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
              {editingId ? 'Editing Existing Meet' : 'New Meet / Sports Fest'}
            </p>
            <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#F8F7F4]">
              {editingId ? form.name || 'Edit Achievement' : 'Publish Inter or Intra Achievement'}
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

        {/* STEP 1: Basic Event Details */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#26262A]">
            <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
              01 · Event Details
            </h3>
            <div className="inline-flex border border-[#26262A] bg-[#0A0A0B]">
              {(['inter-college', 'intra-college'] as CompetitionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm({ ...form, type: t })}
                  className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                    form.type === t
                      ? 'bg-[#D97706] text-white'
                      : 'text-[#A1A1AA] hover:text-[#F8F7F4]'
                  }`}
                >
                  {t === 'inter-college' ? 'Inter-College' : 'Intra-College'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="evt-name" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Sports Fest / Meet Name *
            </label>
            <input
              id="evt-name"
              type="text"
              required
              maxLength={160}
              placeholder="e.g., Rann-Neeti 2026 or Spardha IIT BHU"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>

          <AdminDateRangePicker
            label="Event Dates (Auto-sets Year)"
            startIso={startIso}
            endIso={endIso}
            onChange={({ startIso: nextStart, endIso: nextEnd, label, year }) => {
              setStartIso(nextStart);
              setEndIso(nextEnd);
              setForm((prev) => ({ ...prev, date: label, year }));
            }}
          />

          <div className="space-y-2">
            <label htmlFor="evt-venue-select" className="block text-xs font-mono text-[#A1A1AA]">
              Venue / Host College *
            </label>
            <select
              id="evt-venue-select"
              value={customVenueMode ? '__custom__' : form.venue}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setCustomVenueMode(true);
                  setForm((prev) => ({ ...prev, venue: '' }));
                } else {
                  setCustomVenueMode(false);
                  setForm((prev) => ({ ...prev, venue: e.target.value }));
                }
              }}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
            >
              <optgroup label="IIT Mandi Venues">
                {CAMPUS_VENUES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Other IIT Tracks">
                {ALL_IITS.filter((iit) => iit !== 'IIT Mandi').map((iit) => (
                  <option key={iit} value={`${iit} Athletics Track`}>
                    {iit} Athletics Track
                  </option>
                ))}
              </optgroup>
              <option value="__custom__">Other Venue (Type manually)</option>
            </select>

            {customVenueMode && (
              <input
                type="text"
                aria-label="Custom venue name"
                required
                maxLength={160}
                placeholder="Enter host college or stadium name"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
              />
            )}
          </div>

          <div>
            <label htmlFor="evt-desc" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Short Summary *
            </label>
            <textarea
              id="evt-desc"
              rows={2}
              required
              maxLength={3000}
              placeholder="2–3 lines summarizing team highlights and podium finishes."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>
        </section>

        {/* STEP 2: Medals & Results (Quick Paste + Auto-Tally) */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#26262A]">
            <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
              02 · Medals &amp; Results ({form.results.length} rows · {totalMedals} medals)
            </h3>
            {form.results.length > 0 && (
              <button
                type="button"
                onClick={() => syncTalliesFromRows(form.results)}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Recount from Results</span>
              </button>
            )}
          </div>

          {/* Instant Smart Text / File Importer */}
          <SmartMedalImporter
            mode="event"
            existingCount={form.results.length}
            resetToken={importerResetToken}
            onPendingChange={setPendingImport}
            onApply={handleSmartImport}
          />

          {/* Auto-Synced Medal Tally Strip */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'evt-gold', label: 'Gold', field: 'medalsGold' as const, accent: 'text-[#F59E0B] border-[#F59E0B]/40' },
              { id: 'evt-silver', label: 'Silver', field: 'medalsSilver' as const, accent: 'text-[#E4E4E7] border-[#3F3F46]' },
              { id: 'evt-bronze', label: 'Bronze', field: 'medalsBronze' as const, accent: 'text-[#D97706] border-[#92400E]/60' },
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
                    max={200}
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
                      setForm((p) => ({ ...p, [item.field]: Math.min(200, p[item.field] + 1) }))
                    }
                    className="w-7 h-8 bg-[#141416] border border-[#26262A] hover:border-[#F59E0B] text-sm font-mono text-[#F8F7F4] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Organized Results Table */}
          {form.results.length > 0 && (
            <div className="border border-[#26262A] bg-[#0A0A0B]">
              <div className="px-3 py-2 border-b border-[#26262A] flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
                <span>Saved Event-Wise Results ({form.results.length})</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      results: [],
                      medalsGold: 0,
                      medalsSilver: 0,
                      medalsBronze: 0,
                    }))
                  }
                  className="text-red-400 hover:text-red-300 cursor-pointer"
                >
                  Clear All
                </button>
              </div>
              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] font-mono uppercase text-[#71717A] border-b border-[#26262A]">
                    <tr>
                      <th className="py-2 px-3">Event</th>
                      <th className="py-2 px-2">Athlete</th>
                      <th className="py-2 px-2">Mark</th>
                      <th className="py-2 px-2">Medal</th>
                      <th className="py-2 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E1E22]">
                    {form.results.map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 px-3 font-medium text-[#F8F7F4]">{r.eventName}</td>
                        <td className="py-2 px-2 text-[#D4D4D8]">{r.athleteName}</td>
                        <td className="py-2 px-2 font-mono text-[#A1A1AA]">{r.mark || '—'}</td>
                        <td className="py-2 px-2">
                          <select
                            aria-label={`Change medal for ${r.athleteName}`}
                            value={r.medal}
                            onChange={(e) =>
                              updateRowMedal(i, e.target.value as EventResultRow['medal'])
                            }
                            className="bg-[#141416] border border-[#26262A] px-1.5 py-0.5 text-[11px] text-[#F8F7F4]"
                          >
                            <option value="Gold">Gold</option>
                            <option value="Silver">Silver</option>
                            <option value="Bronze">Bronze</option>
                            <option value="None">None ({r.rank})</option>
                          </select>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeResultRow(i)}
                            className="text-red-400 hover:text-red-300 text-[11px] cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Optional Single-Row Manual Entry (Collapsible so form stays clean) */}
          <div className="border-t border-[#26262A] pt-3">
            <button
              type="button"
              onClick={() => setShowManualRow((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
            >
              {showManualRow ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>Add single result row manually</span>
            </button>

            {showManualRow && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <AthleticsEventSelect
                  ariaLabel="Select competition event (Men or Women)"
                  placeholder="Select Event (e.g., 1500m Men / Women)…"
                  value={resultDraft.eventName}
                  onChange={(eventName) => setResultDraft({ ...resultDraft, eventName })}
                />
                <input
                  type="text"
                  placeholder="Athlete Name"
                  value={resultDraft.athleteName}
                  onChange={(e) => setResultDraft({ ...resultDraft, athleteName: e.target.value })}
                  className="bg-[#0A0A0B] border border-[#26262A] px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                />
                <input
                  type="text"
                  placeholder="Rank (1st)"
                  value={resultDraft.rank}
                  onChange={(e) => setResultDraft({ ...resultDraft, rank: e.target.value })}
                  className="bg-[#0A0A0B] border border-[#26262A] px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                />
                <input
                  type="text"
                  placeholder="Mark (11.20s)"
                  value={resultDraft.mark}
                  onChange={(e) => setResultDraft({ ...resultDraft, mark: e.target.value })}
                  className="bg-[#0A0A0B] border border-[#26262A] px-2.5 py-1.5 text-xs text-[#F8F7F4]"
                />
                <div className="flex gap-1.5">
                  <select
                    aria-label="Result medal"
                    value={resultDraft.medal}
                    onChange={(e) =>
                      setResultDraft({
                        ...resultDraft,
                        medal: e.target.value as EventResultRow['medal'],
                      })
                    }
                    className="flex-1 bg-[#0A0A0B] border border-[#26262A] px-2 py-1.5 text-xs text-[#F8F7F4]"
                  >
                    <option value="Gold">Gold</option>
                    <option value="Silver">Silver</option>
                    <option value="Bronze">Bronze</option>
                    <option value="None">None</option>
                  </select>
                  <button
                    type="button"
                    onClick={addResultRow}
                    className="px-2.5 py-1.5 bg-[#26262A] hover:bg-[#D97706] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* STEP 3: Photos (Drag & Drop) */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-5">
          <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] pb-2.5 border-b border-[#26262A]">
            03 · Cover &amp; Event Photos
          </h3>

          <SingleImageDropzone
            label="Cover Image"
            value={form.coverImage}
            onChange={(nextUrl) => setForm((prev) => ({ ...prev, coverImage: nextUrl }))}
            presets={PRESET_PHOTOS}
          />

          <div className="border-t border-[#26262A] pt-4">
            <MultiImageDropzone
              label="Event Photo Gallery"
              photos={form.photos}
              coverImage={form.coverImage}
              presets={PRESET_PHOTOS}
              onChange={(nextPhotos) => setForm((prev) => ({ ...prev, photos: nextPhotos }))}
            />
          </div>
        </section>

        {/* STEP 4: Squad & Publish */}
        <section className="border border-[#26262A] bg-[#141416] p-5 space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] pb-2.5 border-b border-[#26262A]">
            04 · Squad &amp; Publish
          </h3>

          <div>
            <label htmlFor="evt-participants" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Participating Athletes (auto-filled from imported results, one per line)
            </label>
            <textarea
              id="evt-participants"
              rows={3}
              placeholder="Automatically populated when you paste results above — or add extra athlete names here."
              value={participantsText}
              onChange={(e) => setParticipantsText(e.target.value)}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              <span>Publish live in Achievements</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? 'Saving…' : editingId ? 'Update Achievement' : 'Publish Achievement'}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Right Column: Filterable, Searchable Published Meets List */}
      <aside className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-5 space-y-4 lg:sticky lg:top-24">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
          <div>
            <h2 className="font-athletic text-2xl font-bold uppercase tracking-wide text-[#F8F7F4]">
              Saved Meets ({visibleEvents.length})
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              {isTemplateMode ? 'Local templates active.' : 'Live Firestore records.'}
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

        {/* Filter + Search */}
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            {([
              { key: 'all', label: 'All' },
              { key: 'inter-college', label: 'Inter-College' },
              { key: 'intra-college', label: 'Intra-College' },
            ] as const).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setListFilter(f.key)}
                className={`px-2.5 py-1 text-[11px] font-mono border cursor-pointer ${
                  listFilter === f.key
                    ? 'border-[#F59E0B] text-[#F59E0B] bg-[#0A0A0B]'
                    : 'border-[#26262A] text-[#A1A1AA] hover:text-[#F8F7F4]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search meets"
              placeholder="Filter by meet name, venue, or year…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0A0A0B] border border-[#26262A] pl-8 pr-3 py-1.5 text-xs text-[#F8F7F4]"
            />
          </div>
        </div>

        <div className="divide-y divide-[#26262A] max-h-[680px] overflow-y-auto pr-1">
          {visibleEvents.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#71717A]">No matching meets found.</p>
          ) : (
            visibleEvents.map((evt) => (
              <div
                key={evt.id}
                className={`py-3.5 flex items-start justify-between gap-3 ${
                  editingId === evt.id ? 'bg-[#0A0A0B]/70 -mx-2 px-2 border-l-2 border-[#F59E0B]' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-14 h-11 shrink-0 bg-[#0A0A0B] border border-[#26262A] overflow-hidden">
                    <MediaImage
                      src={evt.coverImage}
                      alt={evt.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-[#F59E0B] uppercase">
                      {evt.type === 'inter-college' ? 'Inter-College' : 'Intra-College'} · {evt.year}
                    </p>
                    <p className="text-sm font-semibold text-[#F8F7F4] mt-0.5 truncate">{evt.name}</p>
                    <p className="text-xs font-mono text-[#A1A1AA] mt-0.5 inline-flex items-center gap-2">
                      <span>
                        {evt.medalsGold}G · {evt.medalsSilver}S · {evt.medalsBronze}B
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#71717A]">
                        <Camera className="w-3 h-3" />
                        {evt.photos.length}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(evt)}
                    aria-label={`Edit "${evt.name}"`}
                    className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {!isTemplateMode && (
                    <button
                      type="button"
                      onClick={() => handleDelete(evt.id, evt.name)}
                      aria-label={`Delete "${evt.name}"`}
                      className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
