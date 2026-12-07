import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  AthleticsRecord,
  EventDiscipline,
  GalleryCategory,
  GalleryPhoto,
  RecordCategory,
  RecordGender,
  RecordType,
  SiteContentConfig,
  SiteLandingConfig,
  TeamMember,
  TeamRole,
} from '../../types/athletics';
import {
  EVENT_DISCIPLINES,
  GALLERY_CATEGORIES,
  getMemberEventCategories,
  getNextTeamSortOrder,
  reorderTeamMembers,
  sortTeamMembers,
  validateGalleryPhotoInput,
  validateRecordInput,
  validateTeamMemberInput,
} from '../../utils/athleticsLogic';
import {
  deleteAthleticsRecord,
  deleteGalleryPhoto,
  deleteTeamMember,
  importStarterTemplatesToFirestore,
  reorderTeamMembersOrder,
  saveAthleticsRecord,
  saveGalleryPhoto,
  saveSiteContentConfig,
  saveSiteLandingConfig,
  saveTeamMember,
} from '../../services/athleticsService';
import { formatImageSourceLabel } from '../../utils/imageUpload';
import { buildRecordPayloadFromDraft, parseRecordsText } from '../../utils/medalTextParser';
import { validateSiteContentInput } from '../../utils/siteContent';
import {
  DEGREE_PROGRAMS,
  formatEventDateRange,
  formatTeamYearOrBatch,
  getBatchYearOptions,
  getTodayIsoDate,
  getYearOptions,
  inferCategoryForStandardEvent,
  MANUAL_PROGRAM_OPTION,
  parseLabelToIsoDates,
  parseTeamYearOrBatch,
  STANDARD_ATHLETICS_EVENTS,
  TEAM_EVENT_CHIPS,
} from '../../utils/adminOptions';
import { MediaImage } from '../MediaImage';
import { SingleImageDropzone } from './ImageDropzone';
import { AdminDateRangePicker } from './AdminDatePicker';

export function AdminRecordsManager({
  records,
  isTemplateMode,
  onChanged,
}: {
  records: AthleticsRecord[];
  isTemplateMode: boolean;
  onChanged: () => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AthleticsRecord, 'id'>>({
    recordType: 'institute-record',
    eventName: STANDARD_ATHLETICS_EVENTS[0].name,
    category: STANDARD_ATHLETICS_EVENTS[0].category,
    gender: 'Men',
    athleteName: '',
    mark: '',
    competition: '',
    year: new Date().getFullYear(),
    notes: '',
    published: true,
    isPlaceholder: false,
  });
  const [customEventMode, setCustomEventMode] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const bulkFileRef = useRef<HTMLInputElement | null>(null);

  const bulkParsed = useMemo(() => parseRecordsText(bulkText), [bulkText]);
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.eventName.toLowerCase().includes(q) ||
        r.athleteName.toLowerCase().includes(q) ||
        r.competition.toLowerCase().includes(q) ||
        String(r.year).includes(q)
    );
  }, [records, searchQuery]);

  const handleBulkSave = async () => {
    if (bulkParsed.drafts.length === 0) return;
    setBusy(true);
    setErrors([]);
    setStatus(null);
    let savedCount = 0;
    try {
      for (const draft of bulkParsed.drafts) {
        const payload = buildRecordPayloadFromDraft(draft);
        const check = validateRecordInput(payload);
        if (check.valid) {
          await saveAthleticsRecord(payload);
          savedCount += 1;
        }
      }
      await onChanged();
      setStatus(`Imported ${savedCount} institute record${savedCount === 1 ? '' : 's'} into Firestore.`);
      setBulkText('');
      setShowBulkPaste(false);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to bulk-import records.']);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const check = validateRecordInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      await saveAthleticsRecord(form, editingId || undefined);
      await onChanged();
      setStatus(editingId ? 'Record updated.' : 'Record saved to Firestore.');
      setEditingId(null);
      setCustomEventMode(false);
      setForm({
        ...form,
        eventName: STANDARD_ATHLETICS_EVENTS[0].name,
        category: STANDARD_ATHLETICS_EVENTS[0].category,
        athleteName: '',
        mark: '',
        competition: '',
        notes: '',
      });
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save record.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
          <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
            {editingId ? 'Edit Record / Honour' : 'Add Institute Record'}
          </h2>
          <div className="flex items-center gap-2">
            {!editingId && (
              <button
                type="button"
                onClick={() => setShowBulkPaste((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#F59E0B]/50 text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0A0A0B] text-[11px] font-mono cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{showBulkPaste ? 'Hide Bulk Paste' : 'Quick Paste List'}</span>
              </button>
            )}
            {editingId && (
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-xs text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </div>

        {showBulkPaste && (
          <div className="border border-[#F59E0B]/35 bg-[#0F0F12] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#A1A1AA]">
                Paste lines like <code className="text-[#F8F7F4]">100m Men - Rahul Sharma - 10.95s - Inter IIT 2025</code>
              </p>
              <button
                type="button"
                onClick={() => bulkFileRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#26262A] hover:bg-[#D97706] text-[11px] font-mono text-white cursor-pointer"
              >
                <FileUp className="w-3 h-3" />
                <span>Upload .txt / .csv</span>
              </button>
              <input
                ref={bulkFileRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setBulkText(await file.text());
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </div>
            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'100m Sprint Men - Rahul Sharma - 10.95s - Inter IIT 2025\nLong Jump Women - Priya Verma - 5.62m - Rann-Neeti 2025'}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs font-mono text-[#F8F7F4]"
            />
            {bulkParsed.drafts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#F59E0B]">
                  Ready to import {bulkParsed.drafts.length} record{bulkParsed.drafts.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleBulkSave()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{busy ? 'Importing…' : `Import ${bulkParsed.drafts.length} Records`}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {errors.length > 0 && (
          <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
            {errors.join(' ')}
          </div>
        )}
        {status && (
          <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            {status}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="rec-type" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Section *
            </label>
            <select
              id="rec-type"
              value={form.recordType}
              onChange={(e) => setForm({ ...form, recordType: e.target.value as RecordType })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-2.5 py-2 text-xs text-[#F8F7F4]"
            >
              <option value="institute-record">Institute Record</option>
              <option value="individual-performance">Individual Performance</option>
              <option value="inter-college">Inter-College Honour</option>
              <option value="milestone">Notable Milestone</option>
              <option value="team-achievement">Team Achievement</option>
            </select>
          </div>
          <div>
            <label htmlFor="rec-cat" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Category *
            </label>
            <select
              id="rec-cat"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as RecordCategory })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-2.5 py-2 text-xs text-[#F8F7F4]"
            >
              <option value="Track">Track</option>
              <option value="Field">Field</option>
              <option value="Relay">Relay</option>
              <option value="Combined">Combined</option>
              <option value="Team">Team</option>
            </select>
          </div>
          <div>
            <label htmlFor="rec-gender" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Division *
            </label>
            <select
              id="rec-gender"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as RecordGender })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-2.5 py-2 text-xs text-[#F8F7F4]"
            >
              <option value="Men">Men</option>
              <option value="Women">Women</option>
              <option value="Mixed">Mixed</option>
              <option value="Open">Open</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="rec-event-select" className="block text-xs font-mono text-[#A1A1AA]">
              Event Name (Auto-sets Category) *
            </label>
            <select
              id="rec-event-select"
              value={
                customEventMode
                  ? '__custom__'
                  : STANDARD_ATHLETICS_EVENTS.some((ev) => ev.name === form.eventName)
                    ? form.eventName
                    : '__custom__'
              }
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setCustomEventMode(true);
                  setForm({ ...form, eventName: '' });
                } else {
                  setCustomEventMode(false);
                  setForm({
                    ...form,
                    eventName: e.target.value,
                    category: inferCategoryForStandardEvent(e.target.value),
                  });
                }
              }}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
            >
              {STANDARD_ATHLETICS_EVENTS.map((ev) => (
                <option key={ev.name} value={ev.name}>
                  {ev.name} ({ev.category})
                </option>
              ))}
              <option value="__custom__">Other / Custom Event</option>
            </select>
            {customEventMode && (
              <input
                type="text"
                aria-label="Custom event name"
                required
                placeholder="Enter event name"
                value={form.eventName}
                onChange={(e) => setForm({ ...form, eventName: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
              />
            )}
          </div>
          <div>
            <label htmlFor="rec-mark" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Timing / Distance *
            </label>
            <input
              id="rec-mark"
              type="text"
              required
              placeholder="e.g., 10.95 s or 6.85 m"
              value={form.mark}
              onChange={(e) => setForm({ ...form, mark: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4] font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="rec-athlete" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Athlete / Squad Name *
            </label>
            <input
              id="rec-athlete"
              type="text"
              required
              value={form.athleteName}
              onChange={(e) => setForm({ ...form, athleteName: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>
          <div>
            <label htmlFor="rec-year" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Year *
            </label>
            <select
              id="rec-year"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4] font-mono"
            >
              {getYearOptions().map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rec-comp" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Competition *
          </label>
          <input
            id="rec-comp"
            type="text"
            required
            value={form.competition}
            onChange={(e) => setForm({ ...form, competition: e.target.value })}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
          />
        </div>

        <div>
          <label htmlFor="rec-notes" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Notes (optional)
          </label>
          <textarea
            id="rec-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{busy ? 'Saving…' : editingId ? 'Update Record' : 'Save Record'}</span>
        </button>
      </form>

      <div className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
          <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
            Records & Honours ({records.length})
          </h2>
          {isTemplateMode && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await importStarterTemplatesToFirestore('records');
                await onChanged();
                setBusy(false);
              }}
              className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0A0A0B] text-xs font-semibold cursor-pointer"
            >
              Import Templates
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search records"
            placeholder="Filter records by event, athlete, or year…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0A0A0B] border border-[#26262A] pl-8 pr-3 py-1.5 text-xs text-[#F8F7F4]"
          />
        </div>

        <div className="divide-y divide-[#26262A] max-h-[540px] overflow-y-auto pr-1">
          {filteredRecords.map((rec) => (
            <div key={rec.id} className="py-3.5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[#F59E0B]">
                  {rec.eventName} · {rec.gender} · {rec.mark}
                </p>
                <p className="text-sm font-semibold text-[#F8F7F4] mt-0.5">{rec.athleteName}</p>
                <p className="text-xs text-[#A1A1AA]">
                  {rec.competition} ({rec.year})
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(isTemplateMode ? null : rec.id);
                    const { id: _ignore, ...rest } = rec;
                    setForm({ ...rest, isPlaceholder: false });
                  }}
                  aria-label={`Edit "${rec.eventName}"`}
                  className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                {!isTemplateMode && (
                  <button
                    type="button"
                    onClick={async () => {
                      setBusy(true);
                      await deleteAthleticsRecord(rec.id);
                      await onChanged();
                      setBusy(false);
                    }}
                    aria-label={`Delete "${rec.eventName}"`}
                    className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminTeamManager({
  members,
  isTemplateMode,
  siteContent,
  landingConfig,
  onChanged,
}: {
  members: TeamMember[];
  isTemplateMode: boolean;
  siteContent: SiteContentConfig;
  landingConfig: SiteLandingConfig;
  onChanged: () => Promise<void>;
}) {
  const defaultBatchYear = new Date().getFullYear() + 1;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [program, setProgram] = useState<string>('B.Tech');
  const [batchYear, setBatchYear] = useState<number>(defaultBatchYear);
  const [manualProgram, setManualProgram] = useState<string>('');
  const [form, setForm] = useState<Omit<TeamMember, 'id'>>({
    name: '',
    role: 'Athlete',
    eventCategory: 'Sprints',
    eventCategories: ['Sprints'],
    primaryEvents: '100m',
    yearOrBatch: formatTeamYearOrBatch('B.Tech', defaultBatchYear),
    bio: '',
    photoUrl: '',
    featured: false,
    sortOrder: getNextTeamSortOrder(members),
    published: true,
    isPlaceholder: false,
  });

  // Team Page Header, Intro Paragraph & Banner Editor state
  const [headerOpen, setHeaderOpen] = useState(false);
  const [teamEyebrow, setTeamEyebrow] = useState(siteContent.teamEyebrow);
  const [teamTitle, setTeamTitle] = useState(siteContent.teamTitle);
  const [teamIntro, setTeamIntro] = useState(siteContent.teamIntro);
  const [trainingGround, setTrainingGround] = useState(siteContent.trainingGround);
  const [campusLocation, setCampusLocation] = useState(siteContent.campusLocation);
  const [trainingHours, setTrainingHours] = useState(siteContent.trainingHours);
  const [contactBlurb, setContactBlurb] = useState(siteContent.contactBlurb);
  const [teamBannerImage, setTeamBannerImage] = useState(landingConfig.teamBannerImage);
  const [savingHeader, setSavingHeader] = useState(false);
  const [headerStatus, setHeaderStatus] = useState<string | null>(null);
  const [headerError, setHeaderError] = useState<string | null>(null);

  useEffect(() => {
    setTeamEyebrow(siteContent.teamEyebrow);
    setTeamTitle(siteContent.teamTitle);
    setTeamIntro(siteContent.teamIntro);
    setTrainingGround(siteContent.trainingGround);
    setCampusLocation(siteContent.campusLocation);
    setTrainingHours(siteContent.trainingHours);
    setContactBlurb(siteContent.contactBlurb);
  }, [siteContent]);

  useEffect(() => {
    setTeamBannerImage(landingConfig.teamBannerImage);
  }, [landingConfig.teamBannerImage]);

  // Ordered roster + drag-and-drop / arrow / position jump state
  const [orderedMembers, setOrderedMembers] = useState<TeamMember[]>(() => sortTeamMembers(members));
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const saveOrderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOrderedMembers(sortTeamMembers(members));
    setOrderDirty(false);
  }, [members]);

  useEffect(() => {
    return () => {
      if (saveOrderTimerRef.current !== null) {
        window.clearTimeout(saveOrderTimerRef.current);
      }
    };
  }, []);

  const persistOrder = async (nextList: TeamMember[]) => {
    if (isTemplateMode || nextList.length === 0) return;
    if (saveOrderTimerRef.current !== null) {
      window.clearTimeout(saveOrderTimerRef.current);
      saveOrderTimerRef.current = null;
    }
    setSavingOrder(true);
    setOrderError(null);
    setOrderStatus(null);
    try {
      await reorderTeamMembersOrder(
        nextList.map((m, idx) => ({ id: m.id, sortOrder: Math.min(1000, idx + 1) }))
      );
      setOrderDirty(false);
      setOrderStatus('Display order saved live on the Our Team page.');
      await onChanged();
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Unable to save display order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const applyReorder = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= orderedMembers.length) return;
    const nextList = reorderTeamMembers(orderedMembers, fromIndex, toIndex);
    setOrderedMembers(nextList);
    setOrderDirty(true);
    setOrderStatus(null);
    setOrderError(null);

    if (!isTemplateMode) {
      if (saveOrderTimerRef.current !== null) {
        window.clearTimeout(saveOrderTimerRef.current);
      }
      saveOrderTimerRef.current = window.setTimeout(() => {
        void persistOrder(nextList);
      }, 650);
    }
  };

  const handleSaveTeamHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    setHeaderError(null);
    setHeaderStatus(null);

    const nextContent: SiteContentConfig = {
      ...siteContent,
      teamEyebrow,
      teamTitle,
      teamIntro,
      trainingGround,
      campusLocation,
      trainingHours,
      contactBlurb,
    };
    const check = validateSiteContentInput(nextContent);
    if (!check.valid) {
      setHeaderError(check.errors.join(' '));
      return;
    }

    setSavingHeader(true);
    try {
      await saveSiteContentConfig(nextContent);
      if (teamBannerImage.trim() !== landingConfig.teamBannerImage.trim()) {
        await saveSiteLandingConfig({
          ...landingConfig,
          teamBannerImage: teamBannerImage.trim(),
        });
      }
      await onChanged();
      setHeaderStatus('Team page heading, intro paragraph, details, and banner saved live.');
    } catch (err) {
      setHeaderError(err instanceof Error ? err.message : 'Unable to save Team page text.');
    } finally {
      setSavingHeader(false);
    }
  };

  const toggleEventCategory = (disc: EventDiscipline) => {
    setForm((prev) => {
      const current = getMemberEventCategories(prev);
      const isSelected = current.includes(disc);
      let next: EventDiscipline[];
      if (isSelected) {
        if (current.length <= 1) return prev;
        next = current.filter((d) => d !== disc);
      } else {
        const merged = new Set<EventDiscipline>([...current, disc]);
        next = EVENT_DISCIPLINES.filter((d) => merged.has(d));
      }
      return {
        ...prev,
        eventCategory: next[0],
        eventCategories: next,
      };
    });
  };

  const toggleEventChip = (chip: string) => {
    const current = form.primaryEvents
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((c) => c.toLowerCase() === chip.toLowerCase());
    const next = exists
      ? current.filter((c) => c.toLowerCase() !== chip.toLowerCase())
      : [...current, chip];
    setForm((prev) => ({ ...prev, primaryEvents: next.join(', ') }));
  };
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resetTeamForm = (
    keepProgram = program,
    keepBatchYear = batchYear,
    keepManual = manualProgram
  ) => {
    setEditingId(null);
    setForm((prev) => {
      const keptCats = getMemberEventCategories(prev);
      return {
        ...prev,
        name: '',
        eventCategory: keptCats[0],
        eventCategories: keptCats,
        primaryEvents: prev.primaryEvents.trim() || '100m',
        yearOrBatch: formatTeamYearOrBatch(keepProgram, keepBatchYear, keepManual),
        bio: '',
        photoUrl: '',
        featured: false,
        sortOrder: getNextTeamSortOrder(orderedMembers),
        isPlaceholder: false,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const resolvedYearOrBatch =
      program === MANUAL_PROGRAM_OPTION
        ? manualProgram.trim()
        : form.yearOrBatch.trim() || formatTeamYearOrBatch(program, batchYear);
    const normalizedCategories = getMemberEventCategories(form);
    const syncedPayload: Omit<TeamMember, 'id'> = {
      ...form,
      eventCategory: normalizedCategories[0],
      eventCategories: normalizedCategories,
      yearOrBatch: resolvedYearOrBatch,
      sortOrder: editingId ? form.sortOrder : getNextTeamSortOrder(orderedMembers),
    };
    const check = validateTeamMemberInput(syncedPayload);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      await saveTeamMember(syncedPayload, editingId || undefined);
      await onChanged();
      setStatus(editingId ? 'Team member updated.' : 'Team member added.');
      resetTeamForm(program, batchYear, manualProgram);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save team member.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Team Page Header, Intro Paragraph & Banner Editor */}
      <section className="border border-[#26262A] bg-[#141416]">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Our Team Page Top Section</span>
            </p>
            <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4] mt-0.5">
              Page Heading, Intro Paragraph &amp; Top Banner
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 max-w-3xl">
              Current top text:{' '}
              <span className="text-[#D4D4D8] font-semibold">{teamTitle || 'Our Team'}</span>
              {teamIntro.trim() ? ` — ${teamIntro.trim()}` : ' (intro paragraph hidden)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHeaderOpen((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#F59E0B]/60 bg-[#0A0A0B] hover:border-[#F59E0B] text-xs font-semibold uppercase tracking-wider text-[#F59E0B] shrink-0 cursor-pointer"
          >
            <span>{headerOpen ? 'Hide Text Editor' : 'Edit Page Text & Banner'}</span>
            {headerOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {headerOpen && (
          <form
            onSubmit={handleSaveTeamHeader}
            className="border-t border-[#26262A] p-5 sm:p-6 space-y-5"
          >
            {headerError && (
              <p
                role="alert"
                className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200"
              >
                {headerError}
              </p>
            )}
            {headerStatus && (
              <p
                role="status"
                className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200"
              >
                {headerStatus}
              </p>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="team-pg-eyebrow"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Top Eyebrow Label (blank to hide)
                    </label>
                    <input
                      id="team-pg-eyebrow"
                      type="text"
                      maxLength={100}
                      value={teamEyebrow}
                      onChange={(e) => setTeamEyebrow(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-pg-title"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Main Page Heading
                    </label>
                    <input
                      id="team-pg-title"
                      type="text"
                      maxLength={100}
                      value={teamTitle}
                      onChange={(e) => setTeamTitle(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="team-pg-intro"
                    className="block text-xs font-mono text-[#A1A1AA] mb-1"
                  >
                    Intro Paragraph Above Contingent (leave blank to hide)
                  </label>
                  <textarea
                    id="team-pg-intro"
                    rows={4}
                    maxLength={800}
                    value={teamIntro}
                    onChange={(e) => setTeamIntro(e.target.value)}
                    placeholder="Write your team overview paragraph here…"
                    className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4] leading-relaxed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="team-pg-ground"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Training Ground (top right)
                    </label>
                    <input
                      id="team-pg-ground"
                      type="text"
                      maxLength={200}
                      value={trainingGround}
                      onChange={(e) => setTrainingGround(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-pg-location"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Campus Location (top right)
                    </label>
                    <input
                      id="team-pg-location"
                      type="text"
                      maxLength={200}
                      value={campusLocation}
                      onChange={(e) => setCampusLocation(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="team-pg-hours"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Training Timings (top right)
                    </label>
                    <input
                      id="team-pg-hours"
                      type="text"
                      maxLength={160}
                      value={trainingHours}
                      onChange={(e) => setTrainingHours(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-pg-contact"
                      className="block text-xs font-mono text-[#A1A1AA] mb-1"
                    >
                      Contact Desk Note (bottom card)
                    </label>
                    <input
                      id="team-pg-contact"
                      type="text"
                      maxLength={400}
                      value={contactBlurb}
                      onChange={(e) => setContactBlurb(e.target.value)}
                      className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3 border-t lg:border-t-0 lg:border-l border-[#26262A] pt-4 lg:pt-0 lg:pl-6">
                <SingleImageDropzone
                  label="Team Page Top Banner Photo (optional)"
                  value={teamBannerImage}
                  onChange={setTeamBannerImage}
                  maxDimension={1400}
                  maxChars={180_000}
                />
                <p className="text-[11px] text-[#71717A] leading-relaxed">
                  Remove the banner photo if you want the page to jump straight from the intro
                  paragraph into the squad roster.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#26262A] flex items-center justify-end">
              <button
                type="submit"
                disabled={savingHeader}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{savingHeader ? 'Saving…' : 'Save Page Text & Banner'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Main Split: Add/Edit Member + Reorderable Contingent Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#26262A]">
            <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
              {editingId ? 'Edit Team Member' : 'Add Team Member or Coach'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setErrors([]);
                  setStatus(null);
                  resetTeamForm();
                }}
                className="text-xs text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {errors.length > 0 && (
            <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
              {errors.join(' ')}
            </div>
          )}
          {status && (
            <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
              {status}
            </p>
          )}

          <div>
            <label htmlFor="tm-name" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Full Name *
            </label>
            <input
              id="tm-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="tm-role" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Role *
              </label>
              <select
                id="tm-role"
                value={form.role}
                onChange={(e) => {
                  const nextRole = e.target.value as TeamRole;
                  if (nextRole === 'Coach') {
                    setProgram('Coaching Staff');
                    setManualProgram('');
                    setForm((prev) => ({
                      ...prev,
                      role: nextRole,
                      eventCategory: 'Coaching Staff',
                      eventCategories: ['Coaching Staff'],
                      primaryEvents: prev.primaryEvents.trim() || 'Track & Field Coaching',
                      yearOrBatch: 'Coaching Staff',
                    }));
                  } else {
                    const nextProgram = program === 'Coaching Staff' ? 'B.Tech' : program;
                    setProgram(nextProgram);
                    setForm((prev) => {
                      const existingCats = getMemberEventCategories(prev);
                      const cleanedCats: EventDiscipline[] =
                        existingCats.length === 1 && existingCats[0] === 'Coaching Staff'
                          ? ['Sprints']
                          : existingCats;
                      return {
                        ...prev,
                        role: nextRole,
                        eventCategory: cleanedCats[0],
                        eventCategories: cleanedCats,
                        yearOrBatch: formatTeamYearOrBatch(nextProgram, batchYear, manualProgram),
                      };
                    });
                  }
                }}
                className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
              >
                <option value="Captain">Captain</option>
                <option value="Vice-Captain">Vice-Captain</option>
                <option value="Coach">Coach</option>
                <option value="Athlete">Athlete</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span id="tm-cat-label" className="block text-xs font-mono text-[#A1A1AA]">
                  Event Categories (select one or more) *
                </span>
                <span className="text-[11px] font-mono text-[#F59E0B]">
                  {getMemberEventCategories(form).length} selected
                </span>
              </div>
              <div
                role="group"
                aria-labelledby="tm-cat-label"
                className="grid grid-cols-2 sm:grid-cols-3 gap-2"
              >
                {EVENT_DISCIPLINES.map((d) => {
                  const selected = getMemberEventCategories(form).includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleEventCategory(d)}
                      className={`px-2.5 py-2 text-xs font-medium border text-left flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F8F7F4]'
                          : 'border-[#26262A] bg-[#0A0A0B] text-[#A1A1AA] hover:border-[#F59E0B]/60 hover:text-[#F8F7F4]'
                      }`}
                    >
                      <span className="truncate">{d}</span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="tm-events" className="block text-xs font-mono text-[#A1A1AA] mb-1.5">
                Primary Events (tap to select) *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {TEAM_EVENT_CHIPS.map((chip) => {
                  const selected = form.primaryEvents
                    .split(',')
                    .map((s) => s.trim().toLowerCase())
                    .includes(chip.toLowerCase());
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleEventChip(chip)}
                      className={`px-2 py-1 text-[11px] font-mono border cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                          : 'border-[#26262A] bg-[#0A0A0B] text-[#A1A1AA] hover:border-[#F59E0B]'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
              <input
                id="tm-events"
                type="text"
                required
                placeholder="e.g., 100m, 200m, 4×100m"
                value={form.primaryEvents}
                onChange={(e) => setForm({ ...form, primaryEvents: e.target.value })}
                className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tm-program" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Program *
                </label>
                <select
                  id="tm-program"
                  value={program}
                  onChange={(e) => {
                    const nextProg = e.target.value;
                    setProgram(nextProg);
                    if (nextProg === MANUAL_PROGRAM_OPTION) {
                      setForm((prev) => ({
                        ...prev,
                        yearOrBatch: manualProgram.trim(),
                      }));
                    } else {
                      setForm((prev) => ({
                        ...prev,
                        yearOrBatch: formatTeamYearOrBatch(nextProg, batchYear),
                      }));
                    }
                  }}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                >
                  {DEGREE_PROGRAMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                  <option value={MANUAL_PROGRAM_OPTION}>Manual (Type Custom)</option>
                </select>
              </div>
              {program === MANUAL_PROGRAM_OPTION ? (
                <div>
                  <label
                    htmlFor="tm-manual-program"
                    className="block text-xs font-mono text-[#F59E0B] mb-1"
                  >
                    Custom Program / Batch *
                  </label>
                  <input
                    id="tm-manual-program"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    placeholder="e.g. MBA 2026, I-PhD, BS-MS 2028"
                    value={manualProgram}
                    onChange={(e) => {
                      const val = e.target.value;
                      setManualProgram(val);
                      setForm((prev) => ({ ...prev, yearOrBatch: val }));
                    }}
                    className="w-full bg-[#0A0A0B] border border-[#F59E0B]/60 focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="tm-batch-year" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Graduating Batch *
                  </label>
                  <select
                    id="tm-batch-year"
                    disabled={program === 'Coaching Staff'}
                    value={batchYear}
                    onChange={(e) => {
                      const nextYr = Number(e.target.value);
                      setBatchYear(nextYr);
                      setForm((prev) => ({
                        ...prev,
                        yearOrBatch: formatTeamYearOrBatch(program, nextYr),
                      }));
                    }}
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4] font-mono disabled:opacity-40"
                  >
                    {Array.from(new Set([...getBatchYearOptions(), batchYear]))
                      .sort((a, b) => b - a)
                      .map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[#26262A] pt-4 space-y-1.5">
            <SingleImageDropzone
              label="Athlete Portrait Photo"
              value={form.photoUrl}
              onChange={(nextUrl) => setForm((prev) => ({ ...prev, photoUrl: nextUrl }))}
              maxDimension={900}
              maxChars={160_000}
            />
            <p className="text-[11px] text-[#71717A]">
              Displays as a portrait card on the Our Team page with click-to-zoom lightbox.
            </p>
          </div>

          <div>
            <label htmlFor="tm-bio" className="block text-xs font-mono text-[#A1A1AA] mb-1">
              Short Bio (optional)
            </label>
            <textarea
              id="tm-bio"
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            />
            <span>Feature on Homepage (shows in Featured Athletes section)</span>
          </label>

          <div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? 'Saving…' : editingId ? 'Update Member' : 'Add Member'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
            <div>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Contingent Roster ({orderedMembers.length})
              </h2>
              <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                Drag rows, use arrows, or pick a position number to set exact public order.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!isTemplateMode && (orderDirty || savingOrder) && (
                <button
                  type="button"
                  disabled={savingOrder}
                  onClick={() => void persistOrder(orderedMembers)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingOrder ? 'Saving Order…' : 'Save Order'}</span>
                </button>
              )}
              {isTemplateMode && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await importStarterTemplatesToFirestore('teamMembers');
                    await onChanged();
                    setBusy(false);
                  }}
                  className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0A0A0B] text-xs font-semibold cursor-pointer"
                >
                  Import Templates
                </button>
              )}
            </div>
          </div>

          {orderError && (
            <p
              role="alert"
              className="border border-red-500/40 bg-red-950/30 p-2.5 text-xs text-red-200"
            >
              {orderError}
            </p>
          )}
          {orderStatus && (
            <p
              role="status"
              className="border border-emerald-500/40 bg-emerald-950/30 p-2.5 text-xs text-emerald-200"
            >
              {orderStatus}
            </p>
          )}
          {isTemplateMode && (
            <p className="text-xs text-[#F59E0B]/90 border border-[#F59E0B]/30 bg-[#F59E0B]/5 p-2.5">
              Showing starter templates. Add your first team member or click Import Templates to
              save a custom display order.
            </p>
          )}

          <div className="divide-y divide-[#26262A] max-h-[640px] overflow-y-auto pr-1">
            {orderedMembers.map((m, idx) => {
              const hasPhoto = m.photoUrl.trim().length > 0;
              const isDropTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;
              return (
                <div
                  key={m.id}
                  draggable={!isTemplateMode}
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    if (isTemplateMode) return;
                    e.preventDefault();
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== idx) {
                      applyReorder(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`py-3 flex items-center justify-between gap-3 transition-colors ${
                    isDropTarget ? 'bg-[#F59E0B]/10 border-t-2 border-t-[#F59E0B]' : ''
                  } ${dragIndex === idx ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {!isTemplateMode && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="text-[#52525B] hover:text-[#F59E0B] cursor-grab active:cursor-grabbing"
                          title="Drag to reorder"
                          aria-hidden="true"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <select
                          aria-label={`Display position for ${m.name}`}
                          value={idx + 1}
                          onChange={(e) => applyReorder(idx, Number(e.target.value) - 1)}
                          className="bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] text-[11px] font-mono text-[#F59E0B] px-1.5 py-1 cursor-pointer"
                        >
                          {orderedMembers.map((_, posIdx) => (
                            <option key={posIdx + 1} value={posIdx + 1}>
                              #{posIdx + 1}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {hasPhoto ? (
                      <div className="w-11 h-14 shrink-0 overflow-hidden border border-[#26262A] bg-[#0A0A0B]">
                        <MediaImage
                          src={m.photoUrl}
                          alt={m.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                    ) : (
                      <div className="w-11 h-14 shrink-0 border border-dashed border-[#3F3F46] bg-[#0A0A0B] flex items-center justify-center text-[10px] font-mono text-[#71717A] text-center leading-tight px-1">
                        No photo
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-[#F59E0B] truncate">
                        {m.role} · {getMemberEventCategories(m).join(' · ')}
                        {m.featured && ' · ★ Homepage'}
                      </p>
                      <p className="text-sm font-semibold text-[#F8F7F4] truncate mt-0.5">
                        {m.name}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {m.primaryEvents} · {m.yearOrBatch}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isTemplateMode && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            setOrderError(null);
                            setOrderStatus(null);
                            try {
                              const { id: _ignore, ...rest } = m;
                              await saveTeamMember(
                                {
                                  ...rest,
                                  eventCategories: getMemberEventCategories(m),
                                  featured: !m.featured,
                                  isPlaceholder: false,
                                },
                                m.id
                              );
                              await onChanged();
                              setOrderStatus(
                                !m.featured
                                  ? `${m.name} is now featured on the Homepage.`
                                  : `Removed ${m.name} from the Homepage.`
                              );
                            } catch (err) {
                              setOrderError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to update Homepage featured status.'
                              );
                            } finally {
                              setBusy(false);
                            }
                          }}
                          title={
                            m.featured
                              ? 'Featured on Homepage (click to remove)'
                              : 'Feature on Homepage'
                          }
                          aria-label={
                            m.featured
                              ? `Remove "${m.name}" from Homepage`
                              : `Feature "${m.name}" on Homepage`
                          }
                          className={`p-1.5 border cursor-pointer transition-colors disabled:opacity-40 ${
                            m.featured
                              ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                              : 'border-[#26262A] text-[#71717A] hover:border-[#F59E0B] hover:text-[#F59E0B]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${m.featured ? 'fill-[#F59E0B]' : ''}`}
                          />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => applyReorder(idx, idx - 1)}
                          aria-label={`Move "${m.name}" up`}
                          className="p-1.5 border border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F59E0B] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedMembers.length - 1}
                          onClick={() => applyReorder(idx, idx + 1)}
                          aria-label={`Move "${m.name}" down`}
                          className="p-1.5 border border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F59E0B] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(isTemplateMode ? null : m.id);
                        const { id: _ignore, ...rest } = m;
                        const parsed = parseTeamYearOrBatch(m.yearOrBatch, defaultBatchYear);
                        setProgram(parsed.program);
                        setBatchYear(parsed.batchYear);
                        setManualProgram(parsed.manualValue);
                        setErrors([]);
                        setStatus(null);
                        const memberCats = getMemberEventCategories(m);
                        setForm({
                          ...rest,
                          eventCategory: memberCats[0],
                          eventCategories: memberCats,
                          yearOrBatch:
                            rest.yearOrBatch.trim() ||
                            formatTeamYearOrBatch(
                              parsed.program,
                              parsed.batchYear,
                              parsed.manualValue
                            ),
                          isPlaceholder: false,
                        });
                      }}
                      aria-label={`Edit "${m.name}"`}
                      className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!isTemplateMode && (
                      <button
                        type="button"
                        onClick={async () => {
                          setBusy(true);
                          await deleteTeamMember(m.id);
                          await onChanged();
                          setBusy(false);
                        }}
                        aria-label={`Delete "${m.name}"`}
                        className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminGalleryManager({
  photos,
  isTemplateMode,
  landingConfig,
  onChanged,
}: {
  photos: GalleryPhoto[];
  isTemplateMode: boolean;
  landingConfig: SiteLandingConfig;
  onChanged: () => Promise<void>;
}) {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photoDateIso, setPhotoDateIso] = useState(todayIso);
  const [form, setForm] = useState<Omit<GalleryPhoto, 'id'>>({
    title: '',
    caption: '',
    category: 'Training Sessions',
    imageUrl: '',
    date: formatEventDateRange(todayIso).label,
    photographer: 'IIT Mandi Athletics Media',
    featuredOnHome: true,
    published: true,
    isPlaceholder: false,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const check = validateGalleryPhotoInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setBusy(true);
    setErrors([]);
    try {
      await saveGalleryPhoto(form, editingId || undefined);
      await onChanged();
      setStatus(editingId ? 'Photo updated.' : 'Photo reference added.');
      setEditingId(null);
      setPhotoDateIso(todayIso);
      setForm({
        ...form,
        title: '',
        caption: '',
        imageUrl: '',
        date: formatEventDateRange(todayIso).label,
      });
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Unable to save photo.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#26262A]">
          <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
            {editingId ? 'Edit Photo Reference' : 'Add Photo Reference'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {errors.length > 0 && (
          <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
            {errors.join(' ')}
          </div>
        )}
        {status && (
          <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
            {status}
          </p>
        )}

        <div>
          <label htmlFor="gal-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Title *
          </label>
          <input
            id="gal-title"
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
          />
        </div>

        <div>
          <label htmlFor="gal-cat" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Category *
          </label>
          <select
            id="gal-cat"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
          >
            {GALLERY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <AdminDateRangePicker
          label="Photo Date"
          showEndDate={false}
          startIso={photoDateIso}
          endIso=""
          onChange={({ startIso: nextIso, label }) => {
            setPhotoDateIso(nextIso);
            setForm((prev) => ({ ...prev, date: label }));
          }}
        />

        <div className="border-t border-[#26262A] pt-4">
          <SingleImageDropzone
            label="Photo"
            required
            value={form.imageUrl}
            onChange={(nextUrl) => setForm((prev) => ({ ...prev, imageUrl: nextUrl }))}
          />
        </div>

        <div>
          <label htmlFor="gal-caption" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Caption
          </label>
          <textarea
            id="gal-caption"
            rows={2}
            value={form.caption}
            onChange={(e) => setForm({ ...form, caption: e.target.value })}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
          <input
            type="checkbox"
            checked={form.featuredOnHome}
            onChange={(e) => setForm({ ...form, featuredOnHome: e.target.checked })}
          />
          <span>Show in Homepage gallery preview</span>
        </label>

        <div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{busy ? 'Saving…' : editingId ? 'Update Photo' : 'Add Photo Reference'}</span>
          </button>
        </div>
      </form>

      <div className="lg:col-span-6 border border-[#26262A] bg-[#141416] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
          <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
            Gallery Photos ({photos.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {isTemplateMode && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await saveSiteLandingConfig({
                      ...landingConfig,
                      useCustomGalleryOnly: true,
                    });
                    await onChanged();
                    setStatus('All default mock gallery photos removed.');
                    setBusy(false);
                  }}
                  className="px-3 py-1.5 border border-red-500/40 text-red-300 hover:bg-red-950/40 text-xs font-semibold cursor-pointer"
                >
                  Remove All Mock Photos
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await importStarterTemplatesToFirestore('galleryPhotos');
                    await onChanged();
                    setBusy(false);
                  }}
                  className="px-3 py-1.5 border border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0A0A0B] text-xs font-semibold cursor-pointer"
                >
                  Import Templates
                </button>
              </>
            )}
            {!isTemplateMode && photos.length === 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await saveSiteLandingConfig({
                    ...landingConfig,
                    useCustomGalleryOnly: false,
                  });
                  await onChanged();
                  setBusy(false);
                }}
                className="px-3 py-1.5 border border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F59E0B] text-xs font-semibold cursor-pointer"
              >
                Restore Starter Photos
              </button>
            )}
          </div>
        </div>

        {photos.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-4">
            No gallery photos published. Use the dropzone on the left to upload your own photos anytime.
          </p>
        ) : (
          <div className="divide-y divide-[#26262A] max-h-[560px] overflow-y-auto pr-1">
            {photos.map((photo) => (
              <div key={photo.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-16 h-12 shrink-0 bg-[#0A0A0B] border border-[#26262A] overflow-hidden">
                    <MediaImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-[#F59E0B]">
                      {photo.category} · {photo.date}
                    </p>
                    <p className="text-sm font-semibold text-[#F8F7F4] mt-0.5 truncate">{photo.title}</p>
                    <p className="text-xs text-[#71717A] truncate">
                      {formatImageSourceLabel(photo.imageUrl)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(isTemplateMode ? null : photo.id);
                      const { id: _ignore, ...rest } = photo;
                      setPhotoDateIso(parseLabelToIsoDates(photo.date).startIso);
                      setForm({ ...rest, isPlaceholder: false });
                    }}
                    aria-label={`Edit "${photo.title}"`}
                    className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {!isTemplateMode && (
                    <button
                      type="button"
                      onClick={async () => {
                        setBusy(true);
                        if (photos.length <= 1 && !landingConfig.useCustomGalleryOnly) {
                          await saveSiteLandingConfig({
                            ...landingConfig,
                            useCustomGalleryOnly: true,
                          });
                        }
                        await deleteGalleryPhoto(photo.id);
                        await onChanged();
                        setBusy(false);
                      }}
                      aria-label={`Delete "${photo.title}"`}
                      className="p-2 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
