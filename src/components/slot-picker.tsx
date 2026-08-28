"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";

type Slot = {
  hour: number;
  label: string;
  booked: boolean;
  past: boolean;
};

/**
 * Installation time-slot picker.
 *
 * Displays 10 AM – 8 PM in one-hour blocks for the current day.
 * Booked and past slots are visually blocked and unselectable.
 * The selected slot hour is stored in a hidden input for the form.
 */
export function SlotPicker({ name = "installationSlot" }: { name?: string }) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Today in IST
  const today = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }),
  );
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dayNames = [
    "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
  ];
  const displayDate = `${dayNames[today.getDay()]}, ${today.getDate()} ${monthNames[today.getMonth()]}`;

  useEffect(() => {
    let cancelled = false;

    async function fetchSlots() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/slots?date=${dateStr}`);
        if (!res.ok) throw new Error("Failed to load slots");
        const data = await res.json();
        if (!cancelled) setSlots(data.slots);
      } catch {
        if (!cancelled) setError("Could not load available slots. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSlots();
    return () => { cancelled = true; };
  }, [dateStr]);

  const available = slots.filter((s) => !s.booked && !s.past);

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
        <div>
          <b>Select installation slot</b>
          <p>{displayDate}</p>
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
              <i className="slot-dot slot-dot-booked" /> Booked
            </span>
            <span className="slot-legend-item">
              <i className="slot-dot slot-dot-selected" /> Selected
            </span>
          </div>

          <div className="slot-grid">
            {slots.map((slot) => {
              const disabled = slot.booked || slot.past;
              const isSelected = selected === slot.hour;

              return (
                <button
                  key={slot.hour}
                  type="button"
                  className={[
                    "slot-btn",
                    isSelected && "slot-selected",
                    slot.booked && "slot-booked",
                    slot.past && "slot-past",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  disabled={disabled}
                  onClick={() => setSelected(isSelected ? null : slot.hour)}
                  aria-label={`${slot.label}${slot.booked ? " – Booked" : slot.past ? " – Unavailable" : ""}`}
                >
                  <span className="slot-time">{slot.label}</span>
                  {slot.booked && (
                    <span className="slot-badge slot-badge-booked">Booked</span>
                  )}
                  {slot.past && !slot.booked && (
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
              No slots available for today. Please try again tomorrow.
            </p>
          )}

          {selected !== null && (
            <div className="slot-confirmation">
              <Icon name="shield" size={14} />
              <span>
                Installation scheduled:{" "}
                <b>
                  {slots.find((s) => s.hour === selected)?.label}
                </b>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
