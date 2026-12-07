import React, { useId } from 'react';
import { Calendar } from 'lucide-react';
import { formatEventDateRange } from '../../utils/adminOptions';

interface AdminDateRangePickerProps {
  startIso: string;
  endIso: string;
  onChange: (next: { startIso: string; endIso: string; label: string; year: number }) => void;
  showEndDate?: boolean;
  label?: string;
}

export function AdminDateRangePicker({
  startIso,
  endIso,
  onChange,
  showEndDate = true,
  label = 'Event Dates',
}: AdminDateRangePickerProps) {
  const startId = useId();
  const endId = useId();

  const handleStartChange = (nextStart: string) => {
    const cleanEnd = endIso && endIso < nextStart ? '' : endIso;
    const formatted = formatEventDateRange(nextStart, cleanEnd || undefined);
    onChange({
      startIso: nextStart,
      endIso: cleanEnd,
      label: formatted.label,
      year: formatted.year,
    });
  };

  const handleEndChange = (nextEnd: string) => {
    const formatted = formatEventDateRange(startIso, nextEnd || undefined);
    onChange({
      startIso,
      endIso: nextEnd,
      label: formatted.label,
      year: formatted.year,
    });
  };

  const preview = formatEventDateRange(startIso, endIso || undefined);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A1A1AA]">
          <Calendar className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
          <span>{label} *</span>
        </span>
        {preview.label && (
          <span className="text-[11px] font-mono text-[#F59E0B] bg-[#0A0A0B] border border-[#26262A] px-2 py-0.5">
            {preview.label}
          </span>
        )}
      </div>

      <div className={`grid grid-cols-1 ${showEndDate ? 'sm:grid-cols-2' : ''} gap-3`}>
        <div>
          <label htmlFor={startId} className="block text-[11px] font-mono text-[#71717A] mb-1">
            {showEndDate ? 'Start Date' : 'Date'}
          </label>
          <input
            id={startId}
            type="date"
            required
            value={startIso}
            onChange={(e) => handleStartChange(e.target.value)}
            className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4] font-mono [color-scheme:dark]"
          />
        </div>

        {showEndDate && (
          <div>
            <label htmlFor={endId} className="block text-[11px] font-mono text-[#71717A] mb-1">
              End Date (optional, for multi-day meets)
            </label>
            <input
              id={endId}
              type="date"
              min={startIso || undefined}
              value={endIso}
              onChange={(e) => handleEndChange(e.target.value)}
              className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-3 py-2 text-sm text-[#F8F7F4] font-mono [color-scheme:dark]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
