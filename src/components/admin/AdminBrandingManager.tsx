import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Link2, Loader2, RotateCcw, Upload } from 'lucide-react';
import type { SiteBranding } from '../../types/athletics';
import { DEFAULT_SITE_BRANDING, saveSiteBranding } from '../../services/athleticsService';
import { estimateImageCharsKb, isDataUrlImage } from '../../utils/imageUpload';
import { uploadFileToCloudinary } from '../../services/cloudinaryService';
import { isCloudinaryUrl } from '../../utils/cloudinaryLogic';
import { TeamLogo } from '../TeamLogo';

interface AdminBrandingManagerProps {
  branding: SiteBranding;
  onChanged: () => Promise<void>;
}

export function AdminBrandingManager({ branding, onChanged }: AdminBrandingManagerProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoUrl, setLogoUrl] = useState(branding.logoUrl);
  const [brandTitle, setBrandTitle] = useState(branding.brandTitle);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [showUrlField, setShowUrlField] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setLogoUrl(branding.logoUrl);
    setBrandTitle(branding.brandTitle);
  }, [branding.logoUrl, branding.brandTitle]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setStatus(null);
    try {
      const uploaded = await uploadFileToCloudinary(file, { isLogo: true });
      setLogoUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload logo to Cloudinary.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      await saveSiteBranding({ logoUrl, brandTitle });
      await onChanged();
      setStatus('Website logo and brand title updated live across the header and footer.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save logo settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      await saveSiteBranding(DEFAULT_SITE_BRANDING);
      await onChanged();
      setLogoUrl(DEFAULT_SITE_BRANDING.logoUrl);
      setBrandTitle(DEFAULT_SITE_BRANDING.brandTitle);
      setStatus('Restored the default IIT Mandi Athletics emblem.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset logo.');
    } finally {
      setSaving(false);
    }
  };

  const isUploaded = isDataUrlImage(logoUrl);
  const isHostedOnCloudinary = isCloudinaryUrl(logoUrl);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 border border-[#26262A] bg-[#141416] p-6 space-y-5"
      >
        <div className="pb-3 border-b border-[#26262A]">
          <p className="text-[11px] font-mono uppercase tracking-widest text-[#F59E0B]">
            Global Site Identity
          </p>
          <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
            Update Team Logo &amp; Header Mark
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Drop a transparent PNG, SVG, or WebP crest. It updates immediately across the top navigation bar and footer for all visitors.
          </p>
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

        {/* Drag & Drop Logo Zone */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor={fileInputId} className="text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
              Team Logo Image
            </label>
            <button
              type="button"
              onClick={() => setShowUrlField((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
            >
              <Link2 className="w-3 h-3" />
              <span>{showUrlField ? 'Hide URL input' : 'Use URL instead'}</span>
            </button>
          </div>

          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragging) setDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDragging(false);
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => !processing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !processing) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Drop or select team logo file"
            className={`border border-dashed p-5 transition-colors cursor-pointer ${
              dragging
                ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                : 'border-[#3F3F46] bg-[#0A0A0B] hover:border-[#F59E0B]'
            }`}
          >
            <input
              ref={fileInputRef}
              id={fileInputId}
              type="file"
              accept="image/png,image/svg+xml,image/webp,image/jpeg,image/*"
              onChange={(e) => void handleFile(e.target.files?.[0])}
              className="sr-only"
            />
            {processing ? (
              <div className="flex items-center justify-center gap-2 py-3 text-xs font-mono text-[#F59E0B]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading logo to Cloudinary CDN…</span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-16 h-16 shrink-0 border border-[#26262A] bg-[#141416] flex items-center justify-center p-2">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Uploaded logo preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Upload className="w-5 h-5 text-[#71717A]" />
                  )}
                </div>
                <div className="text-center sm:text-left space-y-1">
                  <p className="text-sm font-semibold text-[#F8F7F4]">
                    {dragging
                      ? 'Drop logo image here'
                      : logoUrl
                        ? 'Drop a new logo here or click to replace'
                        : 'Drag & drop your team logo here, or click to browse'}
                  </p>
                  <p className="text-xs text-[#A1A1AA]">
                    Supports transparent PNG, SVG, WebP, or JPG — hosted automatically on Cloudinary CDN.
                  </p>
                  {isHostedOnCloudinary && (
                    <p className="text-[11px] font-mono text-emerald-400">
                      Hosted on Cloudinary CDN · Ready to save
                    </p>
                  )}
                  {isUploaded && (
                    <p className="text-[11px] font-mono text-amber-300">
                      Stored in database (~{estimateImageCharsKb(logoUrl)} KB) · Re-upload or migrate to Cloudinary
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {showUrlField && (
            <input
              type="text"
              aria-label="Logo image URL"
              maxLength={500}
              placeholder="https://... or /src/assets/images/logo.png"
              value={isUploaded ? '' : logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
            />
          )}
        </div>

        {/* Brand Wordmark Title */}
        <div>
          <label htmlFor="brand-title" className="block text-xs font-mono text-[#A1A1AA] mb-1">
            Header Wordmark Title *
          </label>
          <input
            id="brand-title"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={brandTitle}
            onChange={(e) => setBrandTitle(e.target.value)}
            className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#26262A]">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#26262A] hover:border-red-500 text-xs font-semibold text-[#A1A1AA] hover:text-red-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default Crest</span>
          </button>

          <button
            type="submit"
            disabled={saving || processing}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Saving…' : 'Save Live Logo'}</span>
          </button>
        </div>
      </form>

      {/* Live Light & Dark Header Previews */}
      <aside className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-6 space-y-5">
        <div className="pb-3 border-b border-[#26262A]">
          <h3 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
            Live Header Preview
          </h3>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Preview how your logo looks on both light and dark pages before saving.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
              Light Header (Home, Achievements, Team)
            </p>
            <div className="bg-[#F8F7F4] border border-[#E4E2DC] px-4 h-16 flex items-center justify-between">
              <TeamLogo
                variant="light"
                logoUrlOverride={logoUrl}
                brandTitleOverride={brandTitle || DEFAULT_SITE_BRANDING.brandTitle}
              />
              <span className="text-[11px] font-mono text-[#71717A] hidden sm:inline">
                Home · Inter IIT · Achievements
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
              Dark Header &amp; Footer (Inter IIT, Admin)
            </p>
            <div className="bg-[#0A0A0B] border border-[#26262A] px-4 h-16 flex items-center justify-between">
              <TeamLogo
                variant="dark"
                logoUrlOverride={logoUrl}
                brandTitleOverride={brandTitle || DEFAULT_SITE_BRANDING.brandTitle}
              />
              <span className="text-[11px] font-mono text-[#71717A] hidden sm:inline">
                Home · Inter IIT · Achievements
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
