import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  ImageOff,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  BuiltInLandingSectionId,
  CustomLandingSection,
  CustomSectionLayout,
  CustomSectionTheme,
  SiteLandingConfig,
} from '../../types/athletics';
import {
  deleteCustomLandingSection,
  saveCustomLandingSection,
  saveSiteLandingConfig,
} from '../../services/athleticsService';
import {
  BUILT_IN_SECTION_LABELS,
  CUSTOM_SECTION_LAYOUTS,
  CUSTOM_SECTION_THEMES,
  DEFAULT_LANDING_CONFIG,
  reorderSectionList,
  resolveLandingSections,
  validateCustomLandingSectionInput,
  validateLandingConfigInput,
} from '../../utils/landingSections';
import { MultiImageDropzone, SingleImageDropzone, type PresetPhotoOption } from './ImageDropzone';

interface AdminLandingManagerProps {
  landingConfig: SiteLandingConfig;
  customSections: CustomLandingSection[];
  onChanged: () => Promise<void>;
}

const IMAGE_PRESETS: PresetPhotoOption[] = [];

const CTA_PRESETS = [
  { value: '', label: 'No button' },
  { value: 'achievements', label: 'Open Achievements Page' },
  { value: 'inter-iit', label: 'Open Inter IIT Page' },
  { value: 'team', label: 'Open Our Team Page' },
  { value: '__external__', label: 'Custom External URL (https://...)' },
] as const;

type SubTab = 'images' | 'sections';

const EMPTY_SECTION_FORM: Omit<CustomLandingSection, 'id'> = {
  eyebrow: '',
  title: '',
  body: '',
  layout: 'split-image',
  theme: 'light',
  images: [],
  ctaLabel: '',
  ctaTarget: '',
  sortOrder: 10,
  published: true,
};

export function AdminLandingManager({
  landingConfig,
  customSections,
  onChanged,
}: AdminLandingManagerProps) {
  const [subTab, setSubTab] = useState<SubTab>('images');
  const [configDraft, setConfigDraft] = useState<SiteLandingConfig>(landingConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configStatus, setConfigStatus] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  // Custom section builder state
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [sectionForm, setSectionForm] = useState<Omit<CustomLandingSection, 'id'>>(EMPTY_SECTION_FORM);
  const [ctaMode, setCtaMode] = useState<string>('');
  const [savingSection, setSavingSection] = useState(false);
  const [sectionStatus, setSectionStatus] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);

  useEffect(() => {
    setConfigDraft(landingConfig);
  }, [landingConfig]);

  const orderedItems = useMemo(
    () => resolveLandingSections(configDraft, customSections, true),
    [configDraft, customSections]
  );

  const persistConfig = async (nextConfig: SiteLandingConfig, successMessage: string) => {
    const check = validateLandingConfigInput(nextConfig);
    if (!check.valid) {
      setConfigError(check.errors.join(' '));
      return;
    }
    setSavingConfig(true);
    setConfigError(null);
    setConfigStatus(null);
    try {
      await saveSiteLandingConfig(nextConfig);
      await onChanged();
      setConfigStatus(successMessage);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : 'Unable to save landing page settings.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveImagesForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistConfig(configDraft, 'Landing page images and hero text saved live.');
  };

  const handleRemoveAllMockImages = async () => {
    const nextConfig: SiteLandingConfig = {
      ...configDraft,
      heroImage: '',
      interIitImage: '',
      teamBannerImage: '',
      useCustomGalleryOnly: true,
    };
    setConfigDraft(nextConfig);
    await persistConfig(
      nextConfig,
      'All default mock images removed across Hero, Inter IIT, Team banner, and Homepage Gallery.'
    );
  };

  const handleRestoreDefaults = async () => {
    const nextConfig: SiteLandingConfig = {
      ...DEFAULT_LANDING_CONFIG,
      sectionOrder: [
        ...DEFAULT_LANDING_CONFIG.sectionOrder,
        ...customSections.map((s) => s.id),
      ],
    };
    setConfigDraft(nextConfig);
    await persistConfig(nextConfig, 'Restored default starter images and section visibility.');
  };

  const toggleBuiltInSection = async (id: BuiltInLandingSectionId) => {
    const keyMap: Record<BuiltInLandingSectionId, keyof Pick<SiteLandingConfig, 'showHero' | 'showInterIit' | 'showAchievements' | 'showGallery'>> = {
      hero: 'showHero',
      'inter-iit': 'showInterIit',
      achievements: 'showAchievements',
      gallery: 'showGallery',
    };
    const field = keyMap[id];
    const nextVisible = !configDraft[field];
    const nextConfig: SiteLandingConfig = {
      ...configDraft,
      [field]: nextVisible,
    };
    setConfigDraft(nextConfig);
    await persistConfig(
      nextConfig,
      `${BUILT_IN_SECTION_LABELS[id].title} ${nextVisible ? 'restored to' : 'removed from'} the landing page.`
    );
  };

  const moveSection = async (id: string, direction: 'up' | 'down') => {
    const currentOrder = orderedItems.map((i) => i.id);
    const nextOrder = reorderSectionList(currentOrder, id, direction);
    if (nextOrder === currentOrder) return;
    const nextConfig: SiteLandingConfig = {
      ...configDraft,
      sectionOrder: nextOrder,
    };
    setConfigDraft(nextConfig);
    await persistConfig(nextConfig, 'Landing section order updated live.');
  };

  const handleSaveCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCustomLandingSectionInput(sectionForm);
    if (!check.valid) {
      setSectionError(check.errors.join(' '));
      return;
    }
    setSavingSection(true);
    setSectionError(null);
    setSectionStatus(null);
    try {
      const savedId = await saveCustomLandingSection(sectionForm, editingSectionId || undefined);
      if (!editingSectionId) {
        const nextOrder = [...orderedItems.map((i) => i.id), savedId];
        await saveSiteLandingConfig({
          ...configDraft,
          sectionOrder: nextOrder,
        });
      }
      await onChanged();
      setSectionStatus(
        editingSectionId
          ? `Updated section "${sectionForm.title}".`
          : `Added new section "${sectionForm.title}" to the landing page.`
      );
      setEditingSectionId(null);
      setSectionForm(EMPTY_SECTION_FORM);
      setCtaMode('');
    } catch (err) {
      setSectionError(err instanceof Error ? err.message : 'Unable to save custom section.');
    } finally {
      setSavingSection(false);
    }
  };

  const handleToggleCustomPublished = async (sec: CustomLandingSection) => {
    setSavingSection(true);
    setSectionError(null);
    try {
      const { id, ...rest } = sec;
      await saveCustomLandingSection({ ...rest, published: !sec.published }, id);
      await onChanged();
      setSectionStatus(
        `"${sec.title}" ${!sec.published ? 'is now visible on' : 'has been hidden from'} the landing page.`
      );
    } catch (err) {
      setSectionError(err instanceof Error ? err.message : 'Unable to update section visibility.');
    } finally {
      setSavingSection(false);
    }
  };

  const handleDeleteCustomSection = async (sec: CustomLandingSection) => {
    setSavingSection(true);
    setSectionError(null);
    try {
      await deleteCustomLandingSection(sec.id);
      const nextOrder = configDraft.sectionOrder.filter((id) => id !== sec.id);
      await saveSiteLandingConfig({
        ...configDraft,
        sectionOrder: nextOrder,
      });
      if (editingSectionId === sec.id) {
        setEditingSectionId(null);
        setSectionForm(EMPTY_SECTION_FORM);
      }
      await onChanged();
      setSectionStatus(`Permanently removed section "${sec.title}".`);
    } catch (err) {
      setSectionError(err instanceof Error ? err.message : 'Unable to delete section.');
    } finally {
      setSavingSection(false);
    }
  };

  const startEditCustomSection = (sec: CustomLandingSection) => {
    setEditingSectionId(sec.id);
    const { id: _ignore, ...rest } = sec;
    setSectionForm(rest);
    if (!rest.ctaTarget) {
      setCtaMode('');
    } else if (['achievements', 'inter-iit', 'team'].includes(rest.ctaTarget)) {
      setCtaMode(rest.ctaTarget);
    } else {
      setCtaMode('__external__');
    }
    setSectionError(null);
    setSectionStatus(null);
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#26262A] bg-[#141416] p-3">
        <div role="tablist" aria-label="Landing editor tools" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'images'}
            onClick={() => setSubTab('images')}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
              subTab === 'images'
                ? 'bg-[#D97706] border-[#D97706] text-white'
                : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
            }`}
          >
            1. Page Background &amp; Banner Images
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'sections'}
            onClick={() => setSubTab('sections')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
              subTab === 'sections'
                ? 'bg-[#D97706] border-[#D97706] text-white'
                : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>2. Add / Remove / Reorder Sections ({orderedItems.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savingConfig}
            onClick={() => void handleRemoveAllMockImages()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-500/40 text-red-300 hover:bg-red-950/50 text-xs font-semibold cursor-pointer"
          >
            <ImageOff className="w-3.5 h-3.5" />
            <span>Remove All Mock Images</span>
          </button>
          <button
            type="button"
            disabled={savingConfig}
            onClick={() => void handleRestoreDefaults()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F59E0B] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Defaults</span>
          </button>
        </div>
      </div>

      {configError && (
        <p role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
          {configError}
        </p>
      )}
      {configStatus && (
        <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
          {configStatus}
        </p>
      )}

      {/* SUB-TAB 1: EDIT / REMOVE MOCK BACKGROUND & BANNER IMAGES */}
      {subTab === 'images' && (
        <form onSubmit={handleSaveImagesForm} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Hero Background + Copy */}
            <div className="lg:col-span-7 border border-[#26262A] bg-[#141416] p-6 space-y-5">
              <div className="pb-3 border-b border-[#26262A]">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                  Main Landing Start Page
                </p>
                <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
                  Hero Background Image &amp; Headline
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Replace the opening background photo with your own team shot, or click Remove to use a clean dark backdrop with no background photo.
                </p>
              </div>

              <SingleImageDropzone
                label="Landing Page Hero Background"
                value={configDraft.heroImage}
                onChange={(nextUrl) => setConfigDraft((prev) => ({ ...prev, heroImage: nextUrl }))}
                presets={IMAGE_PRESETS}
                maxDimension={1400}
                maxChars={195_000}
                helperText="Click 'Remove' above the box if you want to completely remove the hero background image."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#26262A]">
                <div className="sm:col-span-2">
                  <label htmlFor="hero-eyebrow" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Top Eyebrow Label
                  </label>
                  <input
                    id="hero-eyebrow"
                    type="text"
                    maxLength={120}
                    value={configDraft.heroEyebrow}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, heroEyebrow: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                  />
                </div>
                <div>
                  <label htmlFor="hero-line1" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Headline Line 1
                  </label>
                  <input
                    id="hero-line1"
                    type="text"
                    maxLength={80}
                    value={configDraft.heroHeadingLine1}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, heroHeadingLine1: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                  />
                </div>
                <div>
                  <label htmlFor="hero-line2" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Headline Line 2
                  </label>
                  <input
                    id="hero-line2"
                    type="text"
                    maxLength={80}
                    value={configDraft.heroHeadingLine2}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, heroHeadingLine2: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="hero-subtitle" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Hero Subtitle
                  </label>
                  <input
                    id="hero-subtitle"
                    type="text"
                    maxLength={240}
                    value={configDraft.heroSubtitle}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                  />
                </div>
              </div>
            </div>

            {/* Other Site Banner Images */}
            <div className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-6 space-y-6">
              <div className="pb-3 border-b border-[#26262A]">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                  Other Showcase &amp; Page Banners
                </p>
                <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
                  Inter IIT &amp; Team Photos
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Replace or completely remove the mock stadium and contingent banner images.
                </p>
              </div>

              <SingleImageDropzone
                label="Inter IIT Showcase & Banner Image"
                value={configDraft.interIitImage}
                onChange={(nextUrl) =>
                  setConfigDraft((prev) => ({ ...prev, interIitImage: nextUrl }))
                }
                presets={IMAGE_PRESETS}
                maxDimension={1200}
                maxChars={195_000}
                helperText="Shown on the Landing Page Inter IIT block and the Inter IIT page header. Remove to hide the photo."
              />

              <div className="border-t border-[#26262A] pt-5">
                <SingleImageDropzone
                  label="Our Team Page Contingent Banner"
                  value={configDraft.teamBannerImage}
                  onChange={(nextUrl) =>
                    setConfigDraft((prev) => ({ ...prev, teamBannerImage: nextUrl }))
                  }
                  presets={IMAGE_PRESETS}
                  maxDimension={1200}
                  maxChars={195_000}
                  helperText="Shown at the top of the Our Team page. Click Remove to hide this banner completely."
                />
              </div>

              <div className="border-t border-[#26262A] pt-4">
                <label className="flex items-start gap-2.5 text-xs text-[#D4D4D8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configDraft.useCustomGalleryOnly}
                    onChange={(e) =>
                      setConfigDraft((prev) => ({
                        ...prev,
                        useCustomGalleryOnly: e.target.checked,
                      }))
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-[#F8F7F4]">Disable default mock gallery photos</strong>
                    <span className="block text-[11px] text-[#A1A1AA] mt-0.5">
                      When checked, only photos you upload in the Gallery tab appear on the site (even if empty).
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end border border-[#26262A] bg-[#141416] p-4">
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{savingConfig ? 'Saving Changes…' : 'Save Page Images & Hero'}</span>
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 2: ADD / REMOVE / REORDER LANDING SECTIONS */}
      {subTab === 'sections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Ordered List of All Landing Sections */}
          <div className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Live Page Structure
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Landing Page Sections
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Reorder sections, remove any built-in section from the homepage, or edit/delete custom sections you created.
              </p>
            </div>

            <div className="divide-y divide-[#26262A]">
              {orderedItems.map((item, idx) => {
                const isBuiltIn = item.kind === 'built-in';
                const builtInInfo = isBuiltIn
                  ? BUILT_IN_SECTION_LABELS[item.id as BuiltInLandingSectionId]
                  : null;
                const title = isBuiltIn ? builtInInfo?.title : item.customSection?.title;
                const subtitle = isBuiltIn
                  ? builtInInfo?.description
                  : `${item.customSection?.layout} · ${item.customSection?.theme} · ${item.customSection?.images.length ?? 0} photo(s)`;

                return (
                  <div
                    key={item.id}
                    className={`py-3.5 flex items-start justify-between gap-3 ${
                      !item.visible ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#0A0A0B] border border-[#26262A] text-[#F59E0B]">
                          {isBuiltIn ? 'Built-in' : 'Custom'}
                        </span>
                        <span
                          className={`text-[10px] font-mono uppercase ${
                            item.visible ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {item.visible ? 'Visible' : 'Removed / Hidden'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#F8F7F4] mt-1 truncate">{title}</p>
                      <p className="text-[11px] text-[#A1A1AA] line-clamp-2 mt-0.5">{subtitle}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={savingConfig || idx === 0}
                        onClick={() => void moveSection(item.id, 'up')}
                        aria-label={`Move "${title}" up`}
                        className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingConfig || idx === orderedItems.length - 1}
                        onClick={() => void moveSection(item.id, 'down')}
                        aria-label={`Move "${title}" down`}
                        className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {isBuiltIn ? (
                        <button
                          type="button"
                          disabled={savingConfig}
                          onClick={() =>
                            void toggleBuiltInSection(item.id as BuiltInLandingSectionId)
                          }
                          aria-label={
                            item.visible
                              ? `Remove "${title}" from landing page`
                              : `Restore "${title}" to landing page`
                          }
                          className={`p-1.5 border cursor-pointer ${
                            item.visible
                              ? 'border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400'
                              : 'border-emerald-500/40 text-emerald-400 hover:bg-emerald-950/40'
                          }`}
                        >
                          {item.visible ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      ) : (
                        item.customSection && (
                          <>
                            <button
                              type="button"
                              disabled={savingSection}
                              onClick={() => void handleToggleCustomPublished(item.customSection!)}
                              aria-label={
                                item.visible ? `Hide "${title}"` : `Show "${title}"`
                              }
                              className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] cursor-pointer"
                            >
                              {item.visible ? (
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-[#71717A]" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditCustomSection(item.customSection!)}
                              aria-label={`Edit "${title}"`}
                              className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={savingSection}
                              onClick={() => void handleDeleteCustomSection(item.customSection!)}
                              aria-label={`Delete "${title}" permanently`}
                              className="p-1.5 border border-[#26262A] text-[#D4D4D8] hover:border-red-500 hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Add / Edit Custom Section Form */}
          <form
            onSubmit={handleSaveCustomSection}
            className="lg:col-span-7 border border-[#26262A] bg-[#141416] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#26262A]">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                  Custom Section Builder
                </p>
                <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                  {editingSectionId ? 'Edit Custom Section' : 'Add New Section to Landing Page'}
                </h2>
              </div>
              {editingSectionId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingSectionId(null);
                    setSectionForm(EMPTY_SECTION_FORM);
                    setCtaMode('');
                  }}
                  className="text-xs text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {sectionError && (
              <p role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                {sectionError}
              </p>
            )}
            {sectionStatus && (
              <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
                {sectionStatus}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sec-layout" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Section Layout *
                </label>
                <select
                  id="sec-layout"
                  value={sectionForm.layout}
                  onChange={(e) =>
                    setSectionForm((prev) => ({
                      ...prev,
                      layout: e.target.value as CustomSectionLayout,
                    }))
                  }
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                >
                  {CUSTOM_SECTION_LAYOUTS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sec-theme" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Background Theme *
                </label>
                <select
                  id="sec-theme"
                  value={sectionForm.theme}
                  onChange={(e) =>
                    setSectionForm((prev) => ({
                      ...prev,
                      theme: e.target.value as CustomSectionTheme,
                    }))
                  }
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                >
                  {CUSTOM_SECTION_THEMES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="sec-eyebrow" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Small Eyebrow (optional)
                </label>
                <input
                  id="sec-eyebrow"
                  type="text"
                  maxLength={100}
                  placeholder="e.g., Training Camp"
                  value={sectionForm.eyebrow}
                  onChange={(e) => setSectionForm((prev) => ({ ...prev, eyebrow: e.target.value }))}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="sec-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Section Heading *
                </label>
                <input
                  id="sec-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  placeholder="e.g., Kamand High-Altitude Track"
                  value={sectionForm.title}
                  onChange={(e) => setSectionForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sec-body" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Section Description / Content (optional)
              </label>
              <textarea
                id="sec-body"
                rows={3}
                maxLength={3000}
                placeholder="Write a concise description, announcement, or highlight…"
                value={sectionForm.body}
                onChange={(e) => setSectionForm((prev) => ({ ...prev, body: e.target.value }))}
                className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-sm text-[#F8F7F4]"
              />
            </div>

            {sectionForm.layout !== 'text-only' && (
              <div className="border-t border-[#26262A] pt-4">
                <MultiImageDropzone
                  label="Section Photos (add or remove freely)"
                  photos={sectionForm.images}
                  coverImage=""
                  maxCount={6}
                  presets={IMAGE_PRESETS}
                  onChange={(nextImages) =>
                    setSectionForm((prev) => ({ ...prev, images: nextImages }))
                  }
                />
              </div>
            )}

            {/* Optional Call-To-Action Button */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#26262A]">
              <div>
                <label htmlFor="sec-cta-dest" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Action Button Link (optional)
                </label>
                <select
                  id="sec-cta-dest"
                  value={ctaMode}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCtaMode(next);
                    if (next === '') {
                      setSectionForm((prev) => ({ ...prev, ctaLabel: '', ctaTarget: '' }));
                    } else if (next !== '__external__') {
                      setSectionForm((prev) => ({ ...prev, ctaTarget: next }));
                    } else {
                      setSectionForm((prev) => ({ ...prev, ctaTarget: 'https://' }));
                    }
                  }}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
                >
                  {CTA_PRESETS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {ctaMode !== '' && (
                <div>
                  <label htmlFor="sec-cta-label" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    Button Text
                  </label>
                  <input
                    id="sec-cta-label"
                    type="text"
                    maxLength={60}
                    placeholder="e.g., Explore More"
                    value={sectionForm.ctaLabel}
                    onChange={(e) =>
                      setSectionForm((prev) => ({ ...prev, ctaLabel: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
                  />
                </div>
              )}
              {ctaMode === '__external__' && (
                <div className="sm:col-span-2">
                  <label htmlFor="sec-cta-url" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    External URL
                  </label>
                  <input
                    id="sec-cta-url"
                    type="url"
                    maxLength={300}
                    placeholder="https://..."
                    value={sectionForm.ctaTarget}
                    onChange={(e) =>
                      setSectionForm((prev) => ({ ...prev, ctaTarget: e.target.value }))
                    }
                    className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#26262A]">
              <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sectionForm.published}
                  onChange={(e) =>
                    setSectionForm((prev) => ({ ...prev, published: e.target.checked }))
                  }
                />
                <span>Visible on public landing page</span>
              </label>

              <button
                type="submit"
                disabled={savingSection}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {savingSection
                    ? 'Saving…'
                    : editingSectionId
                      ? 'Update Section'
                      : 'Add Section to Landing Page'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
