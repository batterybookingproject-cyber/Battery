"use client";

import Link from "next/link";
import { useState, useActionState, useEffect, type ReactNode } from "react";
import { Icon, Eyebrow, BatteryVisual } from "@/components/ui";
import type { FinderCategory, FitBattery, FitModel } from "@/data/fitment";
import { inr, initials, modelKeyOf, groupKind, slugify } from "@/lib/format";
import { addToCart } from "@/lib/cart/actions";
import { toast } from "@/components/chrome/toast";
import { trackAddToCart } from "@/lib/analytics/events";

export type FinderProps = {
  categories: Record<string, FinderCategory>;
  batteries: FitBattery[];
  groupSpec: Record<string, string>;
  lockedCategory?: string;
  /** Category name → image URL from admin panel. */
  categoryImages?: Record<string, string | null>;
  children?: ReactNode;
};

export function VehicleFinder({ categories: finderCategories, batteries: fitBatteries, groupSpec, lockedCategory = "", categoryImages = {}, children }: FinderProps) {
  const [category, setCategory] = useState(lockedCategory);
  const [makeName, setMakeName] = useState("");
  const [modelKey, setModelKey] = useState("");
  const [query, setQuery] = useState("");

  const locked = Boolean(lockedCategory);
  const config = finderCategories[category];
  const make = config ? config.makes.find(item => item.name === makeName) : undefined;
  const model = make ? make.models.find(item => modelKeyOf(item) === modelKey) : undefined;
  const stage = !config ? 1 : !make ? 2 : !model ? 3 : 4;
  const matches = model ? fitBatteries.filter(battery => battery.group === model.group) : [];
  const term = query.trim().toLowerCase();

  function chooseCategory(name: string) { setCategory(name); setMakeName(""); setModelKey(""); setQuery(""); }
  function chooseMake(name: string) { setMakeName(name); setModelKey(""); setQuery(""); }
  function chooseModel(item: FitModel) { setModelKey(modelKeyOf(item)); setQuery(""); }
  function reset() { chooseCategory(lockedCategory); }

  const steps = locked && config
    ? [config.makeStep, config.modelStep, "Batteries"]
    : ["Vehicle type", config ? config.makeStep : "Brand", config ? config.modelStep : "Model", "Batteries"];
  const stepOffset = locked ? 1 : 0;

  return <>
    <section className="finder-wizard-new">
      <div className="finder-steps">
        {steps.map((label, i) => <div className={stage >= i + 1 + stepOffset ? "active" : ""} key={label}><i>{i + 1}</i><span>{label}</span></div>)}
      </div>

      {stage > (locked ? 2 : 1) && <div className="finder-trail">
        {!locked && <button onClick={reset}><Icon name="check" size={12}/> {category}</button>}
        {make && <button onClick={() => chooseCategory(category)}><Icon name="check" size={12}/> {make.name}</button>}
        {make && model && <button onClick={() => chooseMake(make.name)}><Icon name="check" size={12}/> {model.name} {model.fuel}</button>}
        <button className="finder-trail-reset" onClick={reset}>Start again</button>
      </div>}

      <div className="finder-body">
        {stage === 1 && <>
          <Eyebrow>STEP 01</Eyebrow>
          <h2>What needs a new battery?</h2>
          <p className="finder-hint">Choose a category to see the brands we carry fitment data for.</p>
          <div className="finder-options">
            {Object.entries(finderCategories).map(([name, item]) => <button key={name} onClick={() => chooseCategory(name)} className={categoryImages[name] ? "has-image" : ""}>
              {categoryImages[name]
                ? <img src={categoryImages[name]!} alt={name} className="finder-cat-img"/>
                : <span>{item.symbol}</span>}{name}
            </button>)}
          </div>
        </>}

        {stage === 2 && config && <>
          <Eyebrow>STEP {locked ? "01" : "02"}</Eyebrow>
          <h2>{config.makeHeading}</h2>
          <p className="finder-hint">{config.makeHint}</p>
          <label className="finder-search"><Icon name="search" size={16}/>
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${config.makes.length} ${config.searchNoun}`}/>
          </label>
          <div className="brand-picker">
            {config.makes.filter(item => item.name.toLowerCase().includes(term)).map(item => <button key={item.name} onClick={() => chooseMake(item.name)}>
              <span>{initials(item.name)}</span>
              <b>{item.name}</b>
              <small>{item.models.length} {item.models.length === 1 ? "option" : "options"}</small>
            </button>)}
          </div>
          {config.makes.filter(item => item.name.toLowerCase().includes(term)).length === 0 && <p className="finder-empty">No brand matches “{query}”. <button className="reset-link" onClick={() => setQuery("")}>Clear search</button></p>}
          {!locked && <div className="finder-controls"><button className="button button-light" onClick={reset}>Back</button></div>}
        </>}

        {stage === 3 && config && make && <>
          <Eyebrow>STEP {locked ? "02" : "03"}</Eyebrow>
          <h2>Which {make.name} do you have?</h2>
          <p className="finder-hint">{config.modelHint}</p>
          <label className="finder-search"><Icon name="search" size={16}/>
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${make.models.length} ${make.name} ${config.modelStep.toLowerCase()}s`}/>
          </label>
          <div className="model-picker">
            {make.models.filter(item => `${item.name} ${item.fuel}`.toLowerCase().includes(term)).map(item => <button key={modelKeyOf(item)} onClick={() => chooseModel(item)}>
              <div><b>{item.name}</b><small>{item.fuel} · {item.years}</small></div>
              {/* groupSpec is built from products, so a vehicle whose battery
                  is not stocked yet has no entry — the group code still tells
                  the customer something useful. */}
              <em>{groupSpec[item.group]?.split(" · ")[0] ?? item.group}</em>
              <Icon name="chevron" size={17}/>
            </button>)}
          </div>
          {make.models.filter(item => `${item.name} ${item.fuel}`.toLowerCase().includes(term)).length === 0 && <p className="finder-empty">Nothing matches “{query}”. <button className="reset-link" onClick={() => setQuery("")}>Clear search</button></p>}
          <div className="finder-controls"><button className="button button-light" onClick={() => chooseCategory(category)}>Back to brands</button></div>
        </>}

        {stage === 4 && config && make && model && <>
          <Eyebrow>YOUR MATCHES</Eyebrow>
          <h2>
            {matches.length === 0
              ? `No batteries in stock for your ${make.name} ${model.name} yet.`
              : `${matches.length} ${matches.length === 1 ? "battery fits" : "batteries fit"} your ${make.name} ${model.name}.`}
          </h2>
          <div className="fitment-summary">
            <span><Icon name="check" size={17}/></span>
            <div>
              <b>{make.name} {model.name} · {model.fuel}</b>
              <small>{model.years} · needs {groupSpec[model.group] ?? `a ${model.group} battery`}</small>
            </div>
            <button className="reset-link" onClick={() => chooseMake(make.name)}>Change {config.modelStep.toLowerCase()}</button>
          </div>
          {matches.length === 0 && (
            <p className="finder-empty">
              We know this vehicle takes a {model.group} battery, but nothing in that
              size is listed yet. <Link href="/contact">Ask the power desk</Link> and we
              will source one.
            </p>
          )}

          <div className="fitment-results">
            {matches.map(battery => <article className="fitment-card" key={battery.name} style={{ position: "relative" }}>
              <div className={`fitment-art ${battery.tone} kind-${groupKind(battery.group)}${battery.image ? " has-photo" : ""}`} style={{ position: "relative", zIndex: 2 }}>
                {battery.tag && <span>{battery.tag}</span>}
                {battery.image
                  ? <img className="product-photo" src={battery.image} alt={battery.imageAlt} loading="lazy"/>
                  : <BatteryVisual tone={battery.tone} compact/>}
              </div>
              <div className="fitment-copy">
                <small>{battery.brand}</small>
                <h3>{battery.name}</h3>
                {groupSpec[battery.group] && <p>{groupSpec[battery.group]}</p>}
                <div className="fitment-facts">
                  <span><Icon name="check" size={12}/> Confirmed fit</span>
                  <span><Icon name="shield" size={12}/> {battery.warranty} warranty</span>
                  <span><Icon name="truck" size={12}/> Free installation</span>
                </div>
                <div className="fitment-price">
                  <strong>{inr(battery.price)}</strong>
                  <del>{inr(battery.mrp)}</del>
                  <b>{Math.round((1 - battery.price / battery.mrp) * 100)}% off</b>
                </div>
                <Link href={`/products/${slugify(battery.name)}`} style={{ position: "absolute", inset: 0, zIndex: 1 }} aria-label={`View ${battery.name} details`}/>
                <div className="fitment-actions" style={{ position: "relative", zIndex: 2 }}>
                  <Link className="button button-dark" href={`/products/${slugify(battery.name)}`}>View battery <Icon name="arrow"/></Link>
                  <FinderAddToCart battery={battery} />
                </div>
              </div>
            </article>)}
          </div>
          <div className="finder-controls">
            <button className="button button-light" onClick={() => chooseMake(make.name)}>Back to models</button>
            <button className="reset-link" onClick={reset}>Start again</button>
          </div>
        </>}
      </div>
    </section>
    {!model && children}
  </>;
}

function FinderAddToCart({ battery }: { battery: FitBattery }) {
  const [state, action, pending] = useActionState(addToCart, {});

  useEffect(() => {
    if (!state.message) return;
    toast(state.message);
    trackAddToCart({
      item_id: battery.variantId,
      item_name: battery.name,
      price: battery.price,
      quantity: 1,
    });
  }, [state.message, battery]);

  return (
    <form action={action}>
      <input type="hidden" name="variantId" value={battery.variantId} />
      <input type="hidden" name="quantity" value="1" />
      <button className="button button-light" disabled={pending || !battery.variantId} onClick={(e) => e.stopPropagation()}>
        {pending ? "Adding…" : "Add to cart"}
      </button>
    </form>
  );
}
