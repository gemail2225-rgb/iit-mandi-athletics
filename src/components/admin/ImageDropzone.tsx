import React, { useId, useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Trash2, Upload, X } from 'lucide-react';
import { MediaImage } from '../MediaImage';
import {
  computeEventImagePayloadChars,
  estimateImageCharsKb,
  isDataUrlImage,
  MAX_EVENT_TOTAL_IMAGE_CHARS,
} from '../../utils/imageUpload';
import { uploadFileToCloudinary } from '../../services/cloudinaryService';
import { isCloudinaryUrl } from '../../utils/cloudinaryLogic';

export interface PresetPhotoOption {
  label: string;
  url: string;
}

interface SingleImageDropzoneProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  presets?: PresetPhotoOption[];
  required?: boolean;
  helperText?: string;
  maxDimension?: number;
  maxChars?: number;
}

export function SingleImageDropzone({
  label,
  value,
  onChange,
  presets,
  required = false,
  helperText,
  maxDimension = 1200,
}: SingleImageDropzoneProps) {
  const inputId = useId();
  const urlInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showUrlField, setShowUrlField] = useState(false);

  const isUploadedDataUrl = isDataUrlImage(value);
  const isHostedOnCloudinary = isCloudinaryUrl(value);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setUploadError(null);
    try {
      const uploaded = await uploadFileToCloudinary(file, {
        maxWidth: Math.max(1200, maxDimension),
      });
      onChange(uploaded.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo to Cloudinary.');
    } finally {
      setProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
          {label} {required ? '*' : ''}
        </label>
        <div className="flex items-center gap-3">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setUploadError(null);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA] hover:text-red-400 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowUrlField((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
          >
            <Link2 className="w-3 h-3" />
            <span>{showUrlField ? 'Hide URL input' : 'Use URL instead'}</span>
          </button>
        </div>
      </div>

      {/* Dropzone + Live Preview */}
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
        onDrop={handleDrop}
        onClick={() => !processing && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !processing) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label={`Upload ${label} by clicking or dragging an image file`}
        className={`border border-dashed p-3.5 transition-colors cursor-pointer ${
          dragging
            ? 'border-[#F59E0B] bg-[#F59E0B]/10'
            : 'border-[#3F3F46] bg-[#0A0A0B] hover:border-[#F59E0B]'
        }`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="sr-only"
        />

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-4 aspect-[16/10] bg-[#141416] border border-[#26262A] overflow-hidden relative">
            {value ? (
              <MediaImage
                src={value}
                alt={`${label} preview`}
                fallbackTitle="Preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#71717A] gap-1">
                <Upload className="w-5 h-5" />
                <span className="text-[10px] font-mono uppercase">No photo</span>
              </div>
            )}
          </div>

          <div className="sm:col-span-8 space-y-1.5">
            {processing ? (
              <div className="flex items-center gap-2 text-xs text-[#F59E0B] font-mono">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading photo to Cloudinary CDN…</span>
              </div>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#F8F7F4] flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span>
                    {dragging
                      ? 'Drop photo here'
                      : value
                        ? 'Drop a new photo here or click to replace'
                        : 'Drag & drop a photo here, or click to browse'}
                  </span>
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  JPG, PNG, or WebP (up to 10 MB) — uploaded automatically to Cloudinary CDN for fast loading.
                </p>
                {isHostedOnCloudinary && (
                  <p className="text-[11px] font-mono text-emerald-400">
                    Hosted on Cloudinary CDN · Lightweight URL
                  </p>
                )}
                {isUploadedDataUrl && (
                  <p className="text-[11px] font-mono text-amber-300">
                    Embedded in database (~{estimateImageCharsKb(value)} KB) · Re-upload or migrate to Cloudinary
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="text-xs text-red-300 border border-red-500/40 bg-red-950/30 px-3 py-2">
          {uploadError}
        </p>
      )}

      {showUrlField && (
        <div>
          <label htmlFor={urlInputId} className="block text-[11px] font-mono text-[#A1A1AA] mb-1">
            Direct Image URL or Asset Path
          </label>
          <input
            id={urlInputId}
            type="text"
            maxLength={500}
            placeholder="https://... or /src/assets/images/..."
            value={isUploadedDataUrl ? '' : value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            className="w-full bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
          />
        </div>
      )}

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-[#71717A] mr-1">Or pick preset:</span>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setUploadError(null);
                onChange(preset.url);
              }}
              className={`px-2 py-1 text-[11px] border transition-colors cursor-pointer ${
                value === preset.url
                  ? 'border-[#F59E0B] text-[#F59E0B] bg-[#0A0A0B]'
                  : 'border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {helperText && <p className="text-[11px] text-[#71717A]">{helperText}</p>}
    </div>
  );
}

interface MultiImageDropzoneProps {
  label: string;
  photos: string[];
  coverImage: string;
  maxCount?: number;
  presets?: PresetPhotoOption[];
  onChange: (nextPhotos: string[]) => void;
}

export function MultiImageDropzone({
  label,
  photos,
  coverImage,
  maxCount = 15,
  presets,
  onChange,
}: MultiImageDropzoneProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processingCount, setProcessingCount] = useState(0);
  const [urlDraft, setUrlDraft] = useState('');
  const [showUrlRow, setShowUrlRow] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const usedChars = computeEventImagePayloadChars(coverImage, photos);
  const usedKb = Math.round((usedChars * 0.75) / 1024);
  const maxKb = Math.round((MAX_EVENT_TOTAL_IMAGE_CHARS * 0.75) / 1024);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploadError(null);

    const remainingSlots = maxCount - photos.length;
    if (remainingSlots <= 0) {
      setUploadError(`You can attach up to ${maxCount} photos per event.`);
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setProcessingCount(batch.length);

    const nextPhotos = [...photos];
    const errors: string[] = [];

    for (const file of batch) {
      try {
        const uploaded = await uploadFileToCloudinary(file, { maxWidth: 1600 });
        nextPhotos.push(uploaded.url);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Could not upload "${file.name}".`);
      }
    }

    onChange(nextPhotos);
    setProcessingCount(0);
    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const addPhotoUrl = (rawUrl: string) => {
    const clean = rawUrl.trim();
    if (!clean) return;
    setUploadError(null);
    if (photos.length >= maxCount) {
      setUploadError(`A maximum of ${maxCount} photos can be attached to a single meet.`);
      return;
    }
    if (photos.includes(clean)) {
      setUrlDraft('');
      return;
    }
    onChange([...photos, clean]);
    setUrlDraft('');
  };

  const removePhotoAt = (index: number) => {
    setUploadError(null);
    onChange(photos.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
          {label} ({photos.length}/{maxCount})
        </p>
        <div className="flex items-center gap-3">
          {usedChars > 2000 && (
            <span className="text-[11px] font-mono text-[#A1A1AA]">
              {usedKb} / {maxKb} KB
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowUrlRow((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-[#A1A1AA] hover:text-[#F59E0B] cursor-pointer"
          >
            <Link2 className="w-3 h-3" />
            <span>{showUrlRow ? 'Hide URL input' : 'Add via URL'}</span>
          </button>
        </div>
      </div>

      {/* Multi-file Drag & Drop Zone */}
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
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => processingCount === 0 && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && processingCount === 0) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Drop or select one or more event photos"
        className={`border border-dashed px-4 py-5 text-center transition-colors cursor-pointer ${
          dragging
            ? 'border-[#F59E0B] bg-[#F59E0B]/10'
            : 'border-[#3F3F46] bg-[#0A0A0B] hover:border-[#F59E0B]'
        }`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleFiles(e.target.files)}
          className="sr-only"
        />
        {processingCount > 0 ? (
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#F59E0B]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Uploading {processingCount} photo(s) to Cloudinary CDN…</span>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#F8F7F4] inline-flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#F59E0B]" />
              <span>
                {dragging
                  ? 'Drop photos to add to gallery'
                  : 'Drag & drop competition photos here, or click to select files'}
              </span>
            </p>
            <p className="text-[11px] text-[#71717A]">
              Select multiple photos at once — shown on the meet detail page & full-screen lightbox.
            </p>
          </div>
        )}
      </div>

      {uploadError && (
        <p role="alert" className="text-xs text-red-300 border border-red-500/40 bg-red-950/30 px-3 py-2">
          {uploadError}
        </p>
      )}

      {showUrlRow && (
        <div className="flex gap-2">
          <input
            type="text"
            aria-label="Add competition photo URL"
            maxLength={500}
            placeholder="Paste hosted photo URL (https://...) or /src/assets/images/..."
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            className="flex-1 bg-[#0A0A0B] border border-[#26262A] px-3 py-2 text-xs text-[#F8F7F4]"
          />
          <button
            type="button"
            onClick={() => addPhotoUrl(urlDraft)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#26262A] hover:bg-[#D97706] text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Add URL</span>
          </button>
        </div>
      )}

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#71717A]">
          <span>Quick add:</span>
          {presets.map((preset) => (
            <button
              key={`gal-${preset.label}`}
              type="button"
              onClick={() => addPhotoUrl(preset.url)}
              className="px-2 py-0.5 border border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F59E0B] cursor-pointer"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
          {photos.map((url, idx) => (
            <div
              key={`${idx}-${url.slice(0, 32)}`}
              className="relative aspect-[4/3] bg-[#0A0A0B] border border-[#26262A] overflow-hidden group"
            >
              <MediaImage
                src={url}
                alt={`Event photo ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removePhotoAt(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute top-1 right-1 w-6 h-6 bg-[#0A0A0B]/90 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
