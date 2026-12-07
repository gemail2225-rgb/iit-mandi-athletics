import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { SiteContentConfig, SocialLinkItem } from '../../types/athletics';
import { saveSiteContentConfig } from '../../services/athleticsService';
import {
  DEFAULT_SITE_CONTENT,
  MAX_SOCIAL_LINKS,
  normalizeSocialUrl,
  SOCIAL_PLATFORM_PRESETS,
  validateSiteContentInput,
} from '../../utils/siteContent';

interface AdminSiteContentManagerProps {
  siteContent: SiteContentConfig;
  onChanged: () => Promise<void>;
}

type ContentSubTab = 'footer-socials' | 'page-copy';

function cloneSiteContent(src: SiteContentConfig): SiteContentConfig {
  return {
    ...src,
    socialLinks: src.socialLinks.map((item) => ({ ...item })),
  };
}

export function AdminSiteContentManager({
  siteContent,
  onChanged,
}: AdminSiteContentManagerProps) {
  const [subTab, setSubTab] = useState<ContentSubTab>('footer-socials');
  const [draft, setDraft] = useState<SiteContentConfig>(() => cloneSiteContent(siteContent));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setDraft(cloneSiteContent(siteContent));
  }, [siteContent]);

  const updateField = <K extends Exclude<keyof SiteContentConfig, 'socialLinks'>>(
    key: K,
    value: SiteContentConfig[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const addSocialLink = (preset?: {
    label: string;
    handlePlaceholder: string;
    baseUrl: string;
  }) => {
    if (draft.socialLinks.length >= MAX_SOCIAL_LINKS) {
      setError(`You can add up to ${MAX_SOCIAL_LINKS} social links.`);
      return;
    }
    setError(null);
    const next: SocialLinkItem = preset
      ? { label: preset.label, handle: '', url: preset.baseUrl }
      : { label: '', handle: '', url: 'https://' };
    setDraft((prev) => ({
      ...prev,
      socialLinks: [...prev.socialLinks, next],
    }));
  };

  const updateSocialLink = (index: number, field: keyof SocialLinkItem, value: string) => {
    setDraft((prev) => {
      const next = prev.socialLinks.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      );
      return { ...prev, socialLinks: next };
    });
  };

  const moveSocialLink = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.socialLinks.length) return prev;
      const next = [...prev.socialLinks];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, socialLinks: next };
    });
  };

  const removeSocialLink = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const check = validateSiteContentInput(draft);
    if (!check.valid) {
      setError(check.errors.join(' '));
      return;
    }

    setSaving(true);
    try {
      await saveSiteContentConfig(draft);
      await onChanged();
      setStatus('Site text, footer details, and social links updated live across the website.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save site text and social links.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      const defaults = cloneSiteContent(DEFAULT_SITE_CONTENT);
      await saveSiteContentConfig(defaults);
      await onChanged();
      setDraft(defaults);
      setStatus('Restored default site copy, footer details, and social links.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore defaults.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Sub-Tab Switcher & Reset Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#26262A] bg-[#141416] p-4">
        <div
          role="tablist"
          aria-label="Site text and social settings tabs"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'footer-socials'}
            onClick={() => setSubTab('footer-socials')}
            className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              subTab === 'footer-socials'
                ? 'bg-[#D97706] border-[#D97706] text-white'
                : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
            }`}
          >
            1. Footer, Contact &amp; Social Handles ({draft.socialLinks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'page-copy'}
            onClick={() => setSubTab('page-copy')}
            className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              subTab === 'page-copy'
                ? 'bg-[#D97706] border-[#D97706] text-white'
                : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
            }`}
          >
            2. Page Headings &amp; Copy
          </button>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleResetDefaults()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#26262A] hover:border-red-500 text-xs font-semibold text-[#A1A1AA] hover:text-red-300 cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Defaults</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200">
          {status}
        </p>
      )}

      {subTab === 'footer-socials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Social Links & Handles Manager */}
          <section className="lg:col-span-7 border border-[#26262A] bg-[#141416] p-6 space-y-5">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Footer &amp; Team Page Channels
              </p>
              <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
                Social Links &amp; Handles
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Add, edit, reorder, or delete Instagram, YouTube, LinkedIn, Strava, or any custom
                link. Changes sync automatically to the website footer and the Our Team page.
              </p>
            </div>

            {/* Quick-Add Presets */}
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                Quick-Add Platform ({draft.socialLinks.length}/{MAX_SOCIAL_LINKS})
              </p>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_PLATFORM_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={draft.socialLinks.length >= MAX_SOCIAL_LINKS}
                    onClick={() => addSocialLink(preset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0A0A0B] border border-[#26262A] hover:border-[#F59E0B] disabled:opacity-40 text-xs text-[#D4D4D8] hover:text-[#F8F7F4] cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#F59E0B]" />
                    <span>{preset.label}</span>
                  </button>
                ))}
                <button
                  type="button"
                  disabled={draft.socialLinks.length >= MAX_SOCIAL_LINKS}
                  onClick={() => addSocialLink()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#D97706]/15 border border-[#D97706]/50 hover:border-[#F59E0B] disabled:opacity-40 text-xs font-semibold text-[#F59E0B] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Custom Link</span>
                </button>
              </div>
            </div>

            {/* Active Social Link Rows */}
            <div className="space-y-3">
              {draft.socialLinks.length === 0 ? (
                <div className="border border-dashed border-[#3F3F46] bg-[#0A0A0B] p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#F8F7F4]">No social links added</p>
                  <p className="text-xs text-[#A1A1AA]">
                    The social links bar will stay hidden in the footer and team page until you add
                    one using the buttons above.
                  </p>
                </div>
              ) : (
                draft.socialLinks.map((item, idx) => {
                  const previewUrl = normalizeSocialUrl(item.url);
                  return (
                    <div
                      key={idx}
                      className="border border-[#26262A] bg-[#0A0A0B] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#F59E0B]">
                          Link #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSocialLink(idx, -1)}
                            aria-label={`Move ${item.label || `link ${idx + 1}`} up`}
                            className="p-1.5 border border-[#26262A] hover:border-[#F59E0B] disabled:opacity-30 text-[#A1A1AA] hover:text-[#F8F7F4] cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.socialLinks.length - 1}
                            onClick={() => moveSocialLink(idx, 1)}
                            aria-label={`Move ${item.label || `link ${idx + 1}`} down`}
                            className="p-1.5 border border-[#26262A] hover:border-[#F59E0B] disabled:opacity-30 text-[#A1A1AA] hover:text-[#F8F7F4] cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSocialLink(idx)}
                            aria-label={`Remove ${item.label || `link ${idx + 1}`}`}
                            className="p-1.5 border border-[#26262A] hover:border-red-500 text-[#A1A1AA] hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor={`social-label-${idx}`}
                            className="block text-[11px] font-mono text-[#A1A1AA] mb-1"
                          >
                            Platform Label *
                          </label>
                          <input
                            id={`social-label-${idx}`}
                            type="text"
                            required
                            maxLength={60}
                            placeholder="e.g. Instagram"
                            value={item.label}
                            onChange={(e) => updateSocialLink(idx, 'label', e.target.value)}
                            className="w-full bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`social-handle-${idx}`}
                            className="block text-[11px] font-mono text-[#A1A1AA] mb-1"
                          >
                            Handle / Subtitle (optional)
                          </label>
                          <input
                            id={`social-handle-${idx}`}
                            type="text"
                            maxLength={80}
                            placeholder="e.g. @iitmandi_athletics"
                            value={item.handle}
                            onChange={(e) => updateSocialLink(idx, 'handle', e.target.value)}
                            className="w-full bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`social-url-${idx}`}
                          className="block text-[11px] font-mono text-[#A1A1AA] mb-1"
                        >
                          Profile or Website URL *
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={`social-url-${idx}`}
                            type="text"
                            required
                            maxLength={300}
                            placeholder="https://instagram.com/iitmandi_athletics"
                            value={item.url}
                            onChange={(e) => updateSocialLink(idx, 'url', e.target.value)}
                            className="w-full bg-[#141416] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs font-mono text-[#F8F7F4]"
                          />
                          {previewUrl && /^https?:\/\//i.test(previewUrl) && (
                            <a
                              href={previewUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open ${item.label || 'link'} in new tab`}
                              className="p-2 border border-[#26262A] hover:border-[#F59E0B] text-[#A1A1AA] hover:text-[#F59E0B] shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Footer Copy & Contact Info */}
          <section className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Bottom Bar &amp; Contact Desk
              </p>
              <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
                Footer &amp; Contact Text
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-1">
                Leave any optional line blank to hide it cleanly from the public website.
              </p>
            </div>

            <div>
              <label htmlFor="site-footer-desc" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Footer Description
              </label>
              <textarea
                id="site-footer-desc"
                rows={3}
                maxLength={600}
                value={draft.footerDescription}
                onChange={(e) => updateField('footerDescription', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-campus-loc" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Campus Location
              </label>
              <input
                id="site-campus-loc"
                type="text"
                maxLength={200}
                value={draft.campusLocation}
                onChange={(e) => updateField('campusLocation', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-training-ground" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Training Ground
              </label>
              <input
                id="site-training-ground"
                type="text"
                maxLength={200}
                value={draft.trainingGround}
                onChange={(e) => updateField('trainingGround', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-training-hours" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Training Hours (shown on Team page)
              </label>
              <input
                id="site-training-hours"
                type="text"
                maxLength={160}
                value={draft.trainingHours}
                onChange={(e) => updateField('trainingHours', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-contact-email" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Official Contact Email
              </label>
              <input
                id="site-contact-email"
                type="text"
                maxLength={160}
                placeholder="athletics@iitmandi.ac.in"
                value={draft.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-contact-blurb" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Contact Desk Blurb (Team page)
              </label>
              <textarea
                id="site-contact-blurb"
                rows={2}
                maxLength={400}
                value={draft.contactBlurb}
                onChange={(e) => updateField('contactBlurb', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="site-copyright" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Bottom Copyright Line
              </label>
              <input
                id="site-copyright"
                type="text"
                maxLength={160}
                value={draft.copyrightText}
                onChange={(e) => updateField('copyrightText', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>
          </section>
        </div>
      )}

      {subTab === 'page-copy' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Home Page Buttons & Headings */}
          <section className="border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Landing Page
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Home Buttons &amp; Section Headings
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Hero main title &amp; subtitle are edited in the Landing &amp; Sections tab.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="copy-hero-cta1" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Hero Primary Button
                </label>
                <input
                  id="copy-hero-cta1"
                  type="text"
                  maxLength={60}
                  value={draft.heroPrimaryCta}
                  onChange={(e) => updateField('heroPrimaryCta', e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                />
              </div>
              <div>
                <label htmlFor="copy-hero-cta2" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                  Hero Secondary Button
                </label>
                <input
                  id="copy-hero-cta2"
                  type="text"
                  maxLength={60}
                  value={draft.heroSecondaryCta}
                  onChange={(e) => updateField('heroSecondaryCta', e.target.value)}
                  className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="copy-home-interiit" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Home Inter IIT Section Heading
              </label>
              <input
                id="copy-home-interiit"
                type="text"
                maxLength={100}
                value={draft.homeInterIitHeading}
                onChange={(e) => updateField('homeInterIitHeading', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-home-ach" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Home Achievements Section Heading
              </label>
              <input
                id="copy-home-ach"
                type="text"
                maxLength={100}
                value={draft.homeAchievementsHeading}
                onChange={(e) => updateField('homeAchievementsHeading', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-home-gallery" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Home Photo Gallery Heading
              </label>
              <input
                id="copy-home-gallery"
                type="text"
                maxLength={100}
                value={draft.homeGalleryHeading}
                onChange={(e) => updateField('homeGalleryHeading', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>
          </section>

          {/* Inter IIT Page Copy */}
          <section className="border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Inter IIT Page
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Inter IIT Header &amp; Intro
              </h2>
            </div>

            <div>
              <label htmlFor="copy-interiit-eyebrow" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Eyebrow Tagline
              </label>
              <input
                id="copy-interiit-eyebrow"
                type="text"
                maxLength={100}
                value={draft.interIitEyebrow}
                onChange={(e) => updateField('interIitEyebrow', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-interiit-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Page Title
              </label>
              <input
                id="copy-interiit-title"
                type="text"
                maxLength={100}
                value={draft.interIitTitle}
                onChange={(e) => updateField('interIitTitle', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-interiit-sub" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Intro Description
              </label>
              <textarea
                id="copy-interiit-sub"
                rows={4}
                maxLength={500}
                value={draft.interIitSubtitle}
                onChange={(e) => updateField('interIitSubtitle', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>
          </section>

          {/* Achievements Page Copy */}
          <section className="border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Achievements Page
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Achievements Header &amp; Intro
              </h2>
            </div>

            <div>
              <label htmlFor="copy-ach-eyebrow" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Eyebrow Tagline
              </label>
              <input
                id="copy-ach-eyebrow"
                type="text"
                maxLength={100}
                value={draft.achievementsEyebrow}
                onChange={(e) => updateField('achievementsEyebrow', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-ach-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Page Title
              </label>
              <input
                id="copy-ach-title"
                type="text"
                maxLength={100}
                value={draft.achievementsTitle}
                onChange={(e) => updateField('achievementsTitle', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-ach-sub" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Intro Description
              </label>
              <textarea
                id="copy-ach-sub"
                rows={4}
                maxLength={500}
                value={draft.achievementsSubtitle}
                onChange={(e) => updateField('achievementsSubtitle', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>
          </section>

          {/* Our Team Page Copy */}
          <section className="border border-[#26262A] bg-[#141416] p-6 space-y-4">
            <div className="pb-3 border-b border-[#26262A]">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
                Our Team Page
              </p>
              <h2 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Team Header &amp; Story
              </h2>
            </div>

            <div>
              <label htmlFor="copy-team-eyebrow" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Eyebrow Tagline
              </label>
              <input
                id="copy-team-eyebrow"
                type="text"
                maxLength={100}
                value={draft.teamEyebrow}
                onChange={(e) => updateField('teamEyebrow', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-team-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Page Title
              </label>
              <input
                id="copy-team-title"
                type="text"
                maxLength={100}
                value={draft.teamTitle}
                onChange={(e) => updateField('teamTitle', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>

            <div>
              <label htmlFor="copy-team-intro" className="block text-xs font-mono text-[#A1A1AA] mb-1">
                Team Introduction Paragraph
              </label>
              <textarea
                id="copy-team-intro"
                rows={5}
                maxLength={800}
                value={draft.teamIntro}
                onChange={(e) => updateField('teamIntro', e.target.value)}
                className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-xs text-[#F8F7F4]"
              />
            </div>
          </section>
        </div>
      )}

      {/* Global Save Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#26262A] bg-[#141416] px-6 py-4">
        <p className="text-xs text-[#A1A1AA]">
          Saves both tabs together and updates the public website immediately.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{saving ? 'Saving…' : 'Save Site Text & Socials'}</span>
        </button>
      </div>
    </form>
  );
}
