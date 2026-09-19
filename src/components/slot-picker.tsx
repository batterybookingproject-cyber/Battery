"use client";

import { useEffect, useState, useCallback } from "react";
import { Icon } from "@/components/ui";

type Slot = {
  hour: number;
  label: string;
  booked: boolean;
  past: boolean;
};

/** Returns a date string in IST (YYYY-MM-DD) offset by `offsetDays` from today. */
function getISTDate(offsetDays: number) {
  const now = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  );
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return { dateStr: `${y}-${m}-${d}`, dateObj: now };
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

/**
 * Installation time-slot picker.
 *
 * Displays 10 AM – 8 PM in one-hour blocks.
 * Supports today and the next day via navigation arrows.
 * Booked slots are completely hidden from the grid.
 * Past slots (today only) are visually blocked and unselectable.
 * The selected slot (date + hour) is stored in a hidden input for the form.
 */
export function SlotPicker({ name = "installationSlot" }: { name?: string }) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dayOffset, setDayOffset] = useState(0); // 0 = today, 1 = tomorrow

  const { dateStr, dateObj } = getISTDate(dayOffset);
  const displayDate = `${DAY_NAMES[dateObj.getDay()]}, ${dateObj.getDate()} ${MONTH_NAMES[dateObj.getMonth()]}`;

  const fetchSlots = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/slots?date=${date}`);
      if (!res.ok) throw new Error("Failed to load slots");
      const data = await res.json();
      setSlots(data.slots);
    } catch {
      setError("Could not load available slots. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSlots(dateStr).then(() => {
      if (cancelled) return;
    });
    return () => { cancelled = true; };
  }, [dateStr, fetchSlots]);

  // Clear selection when changing date
  const goToDay = (offset: number) => {
    setSelected(null);
    setDayOffset(offset);
  };

  // Filter out booked slots — they should not appear at all
  const visibleSlots = slots.filter((s) => !s.booked);
  const available = visibleSlots.filter((s) => !s.past);

  return (
    <div className="slot-picker">
      {/* Hidden input carries the selected slot value in the form */}
      <input
        type="hidden"
        name={name}
        value={
          selected !== null
            ? JSON.stringify({ date: dateStr, hour: selected })
            : ""
        }
      />

      <div className="slot-picker-header">
        <div className="slot-picker-icon">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <circle cx="12" cy="16" r="2" />
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          <b>Select installation slot</b>
          <p>{displayDate}</p>
        </div>
        <div className="slot-date-nav">
          <button
            type="button"
            className="slot-nav-btn"
            disabled={dayOffset === 0}
            onClick={() => goToDay(dayOffset - 1)}
            aria-label="Previous day"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            className="slot-nav-btn"
            disabled={dayOffset >= 1}
            onClick={() => goToDay(dayOffset + 1)}
            aria-label="Next day"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </button>
        </div>
      </div>

      {error && (
        <p className="auth-alert auth-alert-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="slot-loading">
          <span className="quick-spinner" />
          <span>Loading available slots…</span>
        </div>
      ) : (
        <>
          <div className="slot-legend">
            <span className="slot-legend-item">
              <i className="slot-dot slot-dot-available" /> Available
            </span>
            <span className="slot-legend-item">
              <i className="slot-dot slot-dot-selected" /> Selected
            </span>
          </div>

          <div className="slot-grid">
            {visibleSlots.map((slot) => {
              const disabled = slot.past;
              const isSelected = selected === slot.hour;

              return (
                <button
                  key={slot.hour}
                  type="button"
                  className={[
                    "slot-btn",
                    isSelected && "slot-selected",
                    slot.past && "slot-past",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  disabled={disabled}
                  onClick={() => setSelected(isSelected ? null : slot.hour)}
                  aria-label={`${slot.label}${slot.past ? " – Unavailable" : ""}`}
                >
                  <span className="slot-time">{slot.label}</span>
                  {slot.past && (
                    <span className="slot-badge slot-badge-past">Passed</span>
                  )}
                  {isSelected && (
                    <span className="slot-badge slot-badge-selected">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {available.length === 0 && !loading && (
            <p className="slot-none">
              No slots available for {dayOffset === 0 ? "today" : "this day"}.{" "}
              {dayOffset === 0 && (
                <button type="button" className="slot-try-tomorrow" onClick={() => goToDay(1)}>
                  Try tomorrow →
                </button>
              )}
            </p>
          )}

          {selected !== null && (
            <div className="slot-confirmation">
              <Icon name="shield" size={14} />
              <span>
                Installation scheduled:{" "}
                <b>
                  {slots.find((s) => s.hour === selected)?.label}
                  {dayOffset > 0 && ` (${displayDate})`}
                </b>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
