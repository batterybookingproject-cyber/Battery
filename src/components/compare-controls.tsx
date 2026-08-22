"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import { toggleCompare, clearCompare, type CompareState } from "@/lib/catalog/compare-actions";
import type { Suggestion } from "@/lib/catalog/suggest";
import { toast } from "@/components/chrome/toast";

const EMPTY: CompareState = {};

/**
 * Comparison list controls.
 *
 * Every one of these is a form posting to a server action, so the list survives
 * a reload and works without JavaScript. `active` arrives from the server; the
 * action's own answer takes over once it responds, which keeps the label right
 * on the click that turned it off.
 */
export function CompareButton({ slug, active = false, wide = false }: { slug: string; active?: boolean; wide?: boolean }) {
  const [state, action, pending] = useActionState(toggleCompare, EMPTY);
  const on = state.active ?? active;

  // The list lives in a cookie with nothing on screen to confirm the change,
  // so say it out loud — especially the "four is the limit" refusal.
  useEffect(() => {
    if (state.error) toast(state.error, "error");
    else if (state.message) toast(state.message);
  }, [state]);

  return (
    <form action={action} className="compare-form">
      <input type="hidden" name="slug" value={slug}/>
      <button
        className={`compare-toggle${on ? " active" : ""}${wide ? " wide" : ""}`}
        disabled={pending}
        aria-pressed={on}
      >
        <Icon name={on ? "check" : "plus"} size={13}/>
        {on ? "In comparison" : "Add to compare"}
      </button>
    </form>
  );
}

/** The × on a comparison column. */
export function RemoveFromCompare({ slug, name }: { slug: string; name: string }) {
  const [, action, pending] = useActionState(toggleCompare, EMPTY);
  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug}/>
      <button disabled={pending} aria-label={`Remove ${name} from the comparison`}>
        <Icon name="close" size={14}/>
      </button>
    </form>
  );
}

export function ClearCompare() {
  const [, action, pending] = useActionState(clearCompare, EMPTY);
  return (
    <form action={action}>
      <button className="button button-light" disabled={pending}>
        {pending ? "Clearing…" : "Clear comparison"}
      </button>
    </form>
  );
}

/**
 * Search-and-add, so a column can be filled without leaving the comparison.
 *
 * It reuses the instant-search endpoint the header overlay calls, and hides
 * batteries already on the list so a result cannot be added twice.
 */
export function ComparePicker({ selected, remaining }: { selected: string[]; remaining: number }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [, action, pending] = useActionState(toggleCompare, EMPTY);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (term.trim().length < 2) { setResults([]); return; }

    // Same debounce-and-abort as the header search: a slow early response must
    // not overwrite a newer one.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        if (response.ok) setResults(await response.json());
      } catch {
        // aborted or offline; leave the previous results in place
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [term]);

  const options = results.filter(r => !selected.includes(r.slug));

  return (
    <div className="compare-picker">
      <label className="compare-picker-field">
        <Icon name="search" size={15}/>
        <input
          ref={field}
          value={term}
          onChange={e => setTerm(e.target.value)}
          placeholder="Search a battery"
          aria-label="Search for a battery to compare"
          disabled={remaining <= 0}
        />
      </label>

      {remaining <= 0 && <p className="compare-picker-note">Remove one to add another.</p>}

      {remaining > 0 && term.trim().length >= 2 && (
        <div className="compare-picker-results">
          {loading && options.length === 0 && <p className="compare-picker-note">Searching…</p>}
          {!loading && options.length === 0 && <p className="compare-picker-note">Nothing matches “{term}”.</p>}
          {options.map(option => (
            <form key={option.slug} action={action} onSubmit={() => { setTerm(""); field.current?.focus(); }}>
              <input type="hidden" name="slug" value={option.slug}/>
              <button disabled={pending}>
                <b>{option.title}</b>
                <small>{option.category} · {option.price}</small>
              </button>
            </form>
          ))}
        </div>
      )}
    </div>
  );
}
