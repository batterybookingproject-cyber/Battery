"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useCallback } from "react";
import { BatteryVisual, Icon } from "@/components/ui";
import type { VehicleMatch, FittingBattery, FinderCategoryTab, CategoryBrand } from "@/lib/catalog/quick-finder";

/** Hardcoded fallback shown on first render before the DB responds. */
const FALLBACK_CATEGORIES: FinderCategoryTab[] = [
  { name: "Car", slug: "car-batteries", placeholder: "Search your car — Creta, Swift, Nexon…" },
  { name: "Inverter", slug: "inverter-batteries", placeholder: "Search your inverter brand…", noFitment: true },
  { name: "Two-wheeler", slug: "two-wheeler-batteries", placeholder: "Search your bike — Activa, Splendor…" },
  { name: "Solar", slug: "solar-batteries", placeholder: "Search your solar brand…", noFitment: true },
];

/**
 * Home page quick finder.
 *
 * For vehicle categories (car, two-wheeler): type a vehicle name → pick model → see matching batteries.
 * For no-fitment categories (inverter, solar, generator): pick a brand → link to filtered collection.
 */
export function QuickFinder() {
  const [categories, setCategories] = useState<FinderCategoryTab[]>(FALLBACK_CATEGORIES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [term, setTerm] = useState("");
  const [vehicles, setVehicles] = useState<VehicleMatch[]>([]);
  const [selected, setSelected] = useState<VehicleMatch | null>(null);
  const [batteries, setBatteries] = useState<FittingBattery[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [showDropdown, setShowDropdown] = useState(true);

  // No-fitment brand picker state
  const [brands, setBrands] = useState<CategoryBrand[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<CategoryBrand | null>(null);
  const [brandSearch, setBrandSearch] = useState("");

  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const category = categories[activeIndex]?.name ?? "Car";
  const categorySlug = categories[activeIndex]?.slug ?? "";
  const isNoFitment = Boolean(categories[activeIndex]?.noFitment);

  // ── Fetch dynamic category tabs once on mount ───────────────────────────
  useEffect(() => {
    let cancelled = false;
    fetch("/api/fitment?categories")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!cancelled && data?.categories?.length) {
          setCategories(data.categories);
          setActiveIndex(prev => Math.min(prev, data.categories.length - 1));
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // ── Reset all state when the category tab changes ───────────────────────
  useEffect(() => {
    setTerm("");
    setVehicles([]);
    setSelected(null);
    setBatteries([]);
    setSearched(false);
    setShowDropdown(true);
    setBrands([]);
    setSelectedBrand(null);
    setBrandSearch("");
  }, [activeIndex]);

  // ── Fetch brands for no-fitment categories when tab is selected ─────────
  useEffect(() => {
    if (!isNoFitment || !categorySlug) return;
    let cancelled = false;
    setBrandsLoading(true);
    fetch(`/api/fitment?brands&slug=${encodeURIComponent(categorySlug)}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!cancelled && data?.brands) setBrands(data.brands);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setBrandsLoading(false); });
    return () => { cancelled = true; };
  }, [isNoFitment, categorySlug]);

  // ── Vehicle search (debounced) ──────────────────────────────────────────
  const doSearch = useCallback(async (searchTerm: string, signal?: AbortSignal) => {
    if (searchTerm.trim().length < 2) { setVehicles([]); setSearched(false); return; }
    setLoading(true);
    try {
      const response = await fetch(
        `/api/fitment?category=${encodeURIComponent(category)}&q=${encodeURIComponent(searchTerm)}`,
        { signal },
      );
      if (response.ok) {
        const data = await response.json();
        setVehicles(data.vehicles ?? []);
        setSearched(true);
        setShowDropdown(true);
      }
    } catch { /* aborted */ } finally { setLoading(false); }
  }, [category]);

  useEffect(() => {
    if (selected || isNoFitment) return;
    if (term.trim().length < 2) { setVehicles([]); setSearched(false); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => doSearch(term, controller.signal), 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [term, selected, doSearch, isNoFitment]);

  // ── Dismiss dropdown when clicking outside ──────────────────────────────
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function choose(vehicle: VehicleMatch) {
    setSelected(vehicle);
    setVehicles([]);
    setShowDropdown(false);
    setTerm(vehicle.label);
    setLoading(true);
    try {
      const response = await fetch(`/api/fitment?group=${encodeURIComponent(vehicle.group)}`);
      if (response.ok) {
        const data = await response.json();
        setBatteries(data.batteries ?? []);
      }
    } finally { setLoading(false); }
  }

  function reset() {
    setSelected(null); setBatteries([]); setTerm(""); setSearched(false); setShowDropdown(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (vehicles.length > 0) choose(vehicles[0]);
      else if (term.trim().length >= 2) doSearch(term);
    }
    if (e.key === "Escape") setShowDropdown(false);
  }

  function handleFocus() {
    if (vehicles.length > 0 || (searched && !selected)) setShowDropdown(true);
  }

  const visibleVehicles = showDropdown ? vehicles : [];
  const filteredBrands = brands.filter(b =>
    b.name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  return <section className="replacement-strip quick-finder">
    <div>
      <span><Icon name="search"/></span>
      <div><b>Find your exact battery</b><p>Match by vehicle, brand or capacity.</p></div>
    </div>

    {/* Category tabs */}
    <div className="replacement-tabs" role="tablist" aria-label="Battery category">
      {categories.map((item, i) => (
        <button key={item.slug} role="tab" aria-selected={activeIndex === i}
          className={activeIndex === i ? "active" : ""}
          onClick={() => setActiveIndex(i)}>
          {item.name}
        </button>
      ))}
    </div>

    {/* ── No-fitment: brand picker ── */}
    {isNoFitment && !selectedBrand && (
      <div className="replacement-input replacement-nofitment">
        {brandsLoading ? (
          <p className="finder-hint" style={{ margin: 0 }}>Loading brands…</p>
        ) : brands.length === 0 ? (
          <>
            <p className="finder-hint" style={{ margin: 0, flexGrow: 1 }}>
              Browse {category} batteries by brand and capacity.
            </p>
            <Link className="button button-dark" href={`/collections/${categorySlug}`}>
              Browse all <Icon name="arrow"/>
            </Link>
          </>
        ) : (
          <div style={{ width: "100%" }}>
            <p className="finder-hint" style={{ marginBottom: 8 }}>
              Which brand do you prefer?
            </p>
            {brands.length > 4 && (
              <input
                className="quick-brand-search"
                value={brandSearch}
                onChange={e => setBrandSearch(e.target.value)}
                placeholder={`Search ${brands.length} brands…`}
                style={{ marginBottom: 8, width: "100%", padding: "6px 10px", borderRadius: 6, border: "1px solid #ddd", fontSize: 13 }}
              />
            )}
            <div className="quick-brand-grid">
              {filteredBrands.map(brand => (
                <button
                  key={brand.slug}
                  className="quick-brand-btn"
                  onClick={() => setSelectedBrand(brand)}
                >
                  <strong>{brand.name}</strong>
                  <small>{brand.count} {brand.count === 1 ? "product" : "products"}</small>
                </button>
              ))}
              {filteredBrands.length === 0 && brandSearch && (
                <p className="finder-hint" style={{ margin: 0 }}>No brand matches &ldquo;{brandSearch}&rdquo;</p>
              )}
            </div>
            <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
              <Link className="button button-light" href={`/collections/${categorySlug}`} style={{ fontSize: 12 }}>
                Browse all {category} batteries
              </Link>
            </div>
          </div>
        )}
      </div>
    )}

    {/* ── No-fitment: selected brand → link to filtered collection ── */}
    {isNoFitment && selectedBrand && (
      <div className="replacement-input replacement-nofitment">
        <div style={{ flexGrow: 1 }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{selectedBrand.name} {category} batteries</p>
          <p className="finder-hint" style={{ margin: 0 }}>{selectedBrand.count} {selectedBrand.count === 1 ? "product" : "products"} available</p>
        </div>
        <button className="quick-reset" onClick={() => setSelectedBrand(null)}>Change</button>
        <Link className="button button-dark" href={`/collections/${categorySlug}?brand=${selectedBrand.slug}`}>
          View batteries <Icon name="arrow"/>
        </Link>
      </div>
    )}

    {/* ── Vehicle search input ── */}
    {!isNoFitment && (
      <div className="replacement-input" ref={boxRef}>
        <input
          ref={inputRef}
          value={term}
          onChange={e => { setTerm(e.target.value); if (selected) { setSelected(null); setBatteries([]); } }}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          placeholder={categories[activeIndex]?.placeholder ?? "Search…"}
          aria-label={categories[activeIndex]?.placeholder ?? "Search"}
          autoComplete="off"
        />
        {loading && !selected && <span className="quick-spinner" aria-label="Searching…"/>}
        {selected
          ? <button className="quick-reset" onClick={reset}>Change</button>
          : <Link href="/battery-finder">Start finder <Icon name="arrow"/></Link>}

        {visibleVehicles.length > 0 && (
          <ul className="quick-results" role="listbox">
            {visibleVehicles.map(vehicle => (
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

        {showDropdown && searched && !loading && vehicles.length === 0 && !selected && (
          <p className="quick-empty">
            No {category.toLowerCase()} matches &ldquo;{term}&rdquo;. <Link href="/battery-finder">Browse the finder</Link>
          </p>
        )}
      </div>
    )}

    {/* ── Vehicle results panel ── */}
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
            No battery mapped to {selected.group} yet. <Link href="/contact">Ask the power desk</Link> and we will source one.
          </p>
        )}

        {batteries.length > 0 && (
          <div className="quick-batteries">
            {batteries.map(battery => (
              <Link className="quick-battery" href={`/products/${battery.slug}`} key={battery.slug}>
                <div className="quick-battery-media">
                  {battery.image
                    ? <img src={battery.image} alt={battery.imageAlt} loading="lazy"/>
                    : <BatteryVisual tone={battery.tone} compact/>}
                </div>
                <div className="quick-battery-copy">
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
