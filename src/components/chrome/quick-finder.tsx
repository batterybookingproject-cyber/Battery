"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import type { VehicleMatch, FittingBattery } from "@/lib/catalog/quick-finder";

const CATEGORIES = ["Car", "Inverter", "Two-wheeler", "Solar"] as const;
type Category = (typeof CATEGORIES)[number];

const PLACEHOLDERS: Record<Category, string> = {
  Car: "Search your car — Creta, Swift, Nexon…",
  Inverter: "Search your inverter — Luminous, 900 VA…",
  "Two-wheeler": "Search your bike — Activa, Splendor…",
  Solar: "Search your solar system — 2 kW…",
};

/**
 * Home page quick finder (documentation section 10).
 *
 * Pick a category, type a vehicle name, choose the model, and the batteries
 * that fit appear inline — without leaving the home page. The full step-by-step
 * finder is still there for anyone who prefers browsing.
 */
export function QuickFinder() {
  const [category, setCategory] = useState<Category>("Car");
  const [term, setTerm] = useState("");
  const [vehicles, setVehicles] = useState<VehicleMatch[]>([]);
  const [selected, setSelected] = useState<VehicleMatch | null>(null);
  const [batteries, setBatteries] = useState<FittingBattery[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Changing category invalidates whatever was found for the previous one.
  useEffect(() => {
    setTerm(""); setVehicles([]); setSelected(null); setBatteries([]); setSearched(false);
  }, [category]);

  // Debounced vehicle lookup, aborting the previous request so a slow early
  // response cannot overwrite a newer one.
  useEffect(() => {
    if (selected) return;
    if (term.trim().length < 2) { setVehicles([]); setSearched(false); return; }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/fitment?category=${encodeURIComponent(category)}&q=${encodeURIComponent(term)}`,
          { signal: controller.signal },
        );
        if (response.ok) {
          const data = await response.json();
          setVehicles(data.vehicles ?? []);
          setSearched(true);
        }
      } catch {
        // aborted or offline — keep what is on screen
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => { clearTimeout(timer); controller.abort(); };
  }, [term, category, selected]);

  // Dismiss the dropdown when focus moves elsewhere.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setVehicles([]);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function choose(vehicle: VehicleMatch) {
    setSelected(vehicle);
    setVehicles([]);
    setTerm(vehicle.label);
    setLoading(true);
    try {
      const response = await fetch(`/api/fitment?group=${encodeURIComponent(vehicle.group)}`);
      if (response.ok) {
        const data = await response.json();
        setBatteries(data.batteries ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setSelected(null); setBatteries([]); setTerm(""); setSearched(false);
  }

  return <section className="replacement-strip quick-finder">
    <div>
      <span><Icon name="search"/></span>
      <div><b>Find your exact battery</b><p>Match by vehicle, brand or capacity.</p></div>
    </div>

    <div className="replacement-tabs" role="tablist" aria-label="Battery category">
      {CATEGORIES.map(item => (
        <button
          key={item}
          role="tab"
          aria-selected={category === item}
          className={category === item ? "active" : ""}
          onClick={() => setCategory(item)}
        >
          {item}
        </button>
      ))}
    </div>

    <div className="replacement-input" ref={boxRef}>
      <input
        value={term}
        onChange={e => { setTerm(e.target.value); if (selected) { setSelected(null); setBatteries([]); } }}
        placeholder={PLACEHOLDERS[category]}
        aria-label={PLACEHOLDERS[category]}
      />
      {selected
        ? <button className="quick-reset" onClick={reset}>Change</button>
        : <Link href="/battery-finder">Start finder <Icon name="arrow"/></Link>}

      {vehicles.length > 0 && (
        <ul className="quick-results" role="listbox">
          {vehicles.map(vehicle => (
            <li key={vehicle.id}>
              <button onClick={() => choose(vehicle)}>
                <span><b>{vehicle.make} {vehicle.model}</b>
                  <small>{[vehicle.variant, vehicle.years].filter(Boolean).join(" · ")}</small>
                </span>
                <em>{vehicle.group}</em>
              </button>
            </li>
          ))}
        </ul>
      )}

      {searched && !loading && vehicles.length === 0 && !selected && (
        <p className="quick-empty">
          No {category.toLowerCase()} matches “{term}”. <Link href="/battery-finder">Browse the finder</Link>
        </p>
      )}
    </div>

    {selected && (
      <div className="quick-panel">
        <div className="quick-panel-head">
          <div>
            <b>{selected.make} {selected.model}{selected.variant ? ` · ${selected.variant}` : ""}</b>
            <small>
              {selected.years ? `${selected.years} · ` : ""}needs a {selected.group} battery
              {batteries.length > 0 && ` · ${batteries.length} ${batteries.length === 1 ? "match" : "matches"}`}
            </small>
          </div>
          <button className="reset-link" onClick={reset}>Search another vehicle</button>
        </div>

        {loading && <p className="admin-hint">Finding batteries…</p>}

        {!loading && batteries.length === 0 && (
          <p className="admin-hint">
            No battery is mapped to {selected.group} yet. <Link href="/contact">Ask the power desk</Link> and we will source one.
          </p>
        )}

        {batteries.length > 0 && (
          <div className="quick-batteries">
            {batteries.map(battery => (
              <Link className="quick-battery" href={`/products/${battery.slug}`} key={battery.slug}>
                <div>
                  <small>{battery.brand ?? "Battery"}</small>
                  <b>{battery.title}</b>
                  <p>
                    {[battery.capacity, `${battery.warrantyMonths} months warranty`]
                      .filter(Boolean).join(" · ")}
                    {battery.stock <= 0 && " · out of stock"}
                  </p>
                </div>
                <div className="quick-price">
                  <strong>{battery.price}</strong>
                  {battery.comparePrice && <del>{battery.comparePrice}</del>}
                  {battery.discount && <b>{battery.discount}</b>}
                  <small>{battery.priceWithoutExchange} without exchange</small>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    )}
  </section>;
}
