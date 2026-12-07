import { useState } from 'react';
import { ALL_GENDERED_ATHLETICS_EVENTS, ATHLETICS_EVENT_GROUPS } from '../../utils/adminOptions';

interface AthleticsEventSelectProps {
  value: string;
  onChange: (nextEvent: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  className?: string;
}

const CUSTOM_SENTINEL = '__custom_event__';

/**
 * Grouped Men's / Women's / Mixed Athletics Event dropdown with an instant
 * "Custom Event..." fallback so admins can pick events like "1500m (Men)" or
 * "1500m (Women)" in one click or type any custom event name.
 */
export function AthleticsEventSelect({
  value,
  onChange,
  ariaLabel = 'Select athletics event',
  placeholder = 'Select Event (Men / Women)…',
  className = '',
}: AthleticsEventSelectProps) {
  const isPreset = value === '' || ALL_GENDERED_ATHLETICS_EVENTS.includes(value);
  const [customOpen, setCustomOpen] = useState(!isPreset);

  const selectValue = customOpen || !isPreset ? CUSTOM_SENTINEL : value;

  return (
    <div className={`space-y-1.5 ${className}`}>
      <select
        aria-label={ariaLabel}
        value={selectValue}
        onChange={(e) => {
          const next = e.target.value;
          if (next === CUSTOM_SENTINEL) {
            setCustomOpen(true);
            if (ALL_GENDERED_ATHLETICS_EVENTS.includes(value)) {
              onChange('');
            }
          } else {
            setCustomOpen(false);
            onChange(next);
          }
        }}
        className="w-full bg-[#0A0A0B] border border-[#26262A] focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
      >
        <option value="">{placeholder}</option>
        {ATHLETICS_EVENT_GROUPS.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </optgroup>
        ))}
        <option value={CUSTOM_SENTINEL}>Custom Event (Type manually)…</option>
      </select>

      {(customOpen || !isPreset) && (
        <input
          type="text"
          aria-label="Custom athletics event name"
          placeholder="Type custom event (e.g., 3000m Women)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-[#0A0A0B] border border-[#F59E0B]/60 focus:border-[#F59E0B] focus:outline-none px-2.5 py-1.5 text-xs text-[#F8F7F4]"
        />
      )}
    </div>
  );
}
