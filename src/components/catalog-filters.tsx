import Link from "next/link";
import { Icon } from "@/components/ui";
import { SORT_LABELS, type CatalogSort } from "@/lib/catalog/queries";

export type FilterState = {
  q?: string;
  capacity?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  sort?: string;
  brand?: string;
  warranty?: string;
  voltage?: string;
};

/** All filter keys that the sidebar manages (excludes sort). */
const FILTER_KEYS = ["q", "capacity", "minPrice", "maxPrice", "inStock", "brand", "warranty", "voltage"] as const;

/**
 * Faceted filter sidebar and sort bar (documentation section 8.1).
 *
 * Submits as a GET form so the filtered view has a shareable URL and works
 * without JavaScript — no client state needed.
 */
export function CatalogToolbar({
  action, count, state,
}: { action: string; count: number; state: FilterState }) {
  return (
    <form className="catalog-toolbar" action={action} method="get">
      {/* Carry the sidebar's selections through when only the sort changes. */}
      {FILTER_KEYS.map(key =>
        state[key] ? <input key={key} type="hidden" name={key} value={state[key]}/> : null)}
      <button type="submit"><Icon name="filter" size={15}/> Filters</button>
      <span><b>{count} {count === 1 ? "product" : "products"}</b> ready for Bengaluru</span>
      <label>Sort
        <select name="sort" defaultValue={state.sort ?? "featured"}>
          {(Object.keys(SORT_LABELS) as CatalogSort[]).map(key => (
            <option key={key} value={key}>{SORT_LABELS[key]}</option>
          ))}
        </select>
      </label>
    </form>
  );
}

export function CatalogFilters({
  action, capacities, brands, warranties, voltages, state,
}: {
  action: string;
  capacities: string[];
  brands: { name: string; slug: string }[];
  warranties: number[];
  voltages: string[];
  state: FilterState;
}) {
  const active = FILTER_KEYS.some(key => Boolean(state[key]));

  return (
    <aside>
      <b>Filter by</b>
      <form action={action} method="get" className="filter-form">
        {state.sort && <input type="hidden" name="sort" value={state.sort}/>}

        <details open>
          <summary>Search<Icon name="plus" size={14}/></summary>
          <div>
            <input name="q" defaultValue={state.q ?? ""} placeholder="Name, SKU or part number" aria-label="Search the catalogue"/>
          </div>
        </details>

        {brands.length > 0 && (
          <details open={Boolean(state.brand)}>
            <summary>Brand<Icon name="plus" size={14}/></summary>
            <div>
              <label><input type="radio" name="brand" value="" defaultChecked={!state.brand}/> All brands</label>
              {brands.map(b => (
                <label key={b.slug}>
                  <input type="radio" name="brand" value={b.slug} defaultChecked={state.brand === b.slug}/> {b.name}
                </label>
              ))}
            </div>
          </details>
        )}

        {capacities.length > 0 && (
          <details open={Boolean(state.capacity)}>
            <summary>Capacity<Icon name="plus" size={14}/></summary>
            <div>
              <label><input type="radio" name="capacity" value="" defaultChecked={!state.capacity}/> Any capacity</label>
              {capacities.map(value => (
                <label key={value}>
                  <input type="radio" name="capacity" value={value} defaultChecked={state.capacity === value}/> {value} Ah
                </label>
              ))}
            </div>
          </details>
        )}

        {warranties.length > 0 && (
          <details open={Boolean(state.warranty)}>
            <summary>Warranty<Icon name="plus" size={14}/></summary>
            <div>
              <label><input type="radio" name="warranty" value="" defaultChecked={!state.warranty}/> Any warranty</label>
              {warranties.map(value => (
                <label key={value}>
                  <input type="radio" name="warranty" value={String(value)} defaultChecked={state.warranty === String(value)}/> {value} months
                </label>
              ))}
            </div>
          </details>
        )}

        {voltages.length > 0 && (
          <details open={Boolean(state.voltage)}>
            <summary>Voltage<Icon name="plus" size={14}/></summary>
            <div>
              <label><input type="radio" name="voltage" value="" defaultChecked={!state.voltage}/> Any voltage</label>
              {voltages.map(value => (
                <label key={value}>
                  <input type="radio" name="voltage" value={value} defaultChecked={state.voltage === value}/> {value} V
                </label>
              ))}
            </div>
          </details>
        )}

        <details open={Boolean(state.minPrice || state.maxPrice)}>
          <summary>Price<Icon name="plus" size={14}/></summary>
          <div className="price-range">
            <input name="minPrice" type="number" min="0" step="100" inputMode="numeric"
              defaultValue={state.minPrice ?? ""} placeholder="Min" aria-label="Minimum price"/>
            <input name="maxPrice" type="number" min="0" step="100" inputMode="numeric"
              defaultValue={state.maxPrice ?? ""} placeholder="Max" aria-label="Maximum price"/>
          </div>
        </details>

        <details open>
          <summary>Availability<Icon name="plus" size={14}/></summary>
          <div>
            <label><input type="checkbox" name="inStock" value="1" defaultChecked={state.inStock === "1"}/> In stock only</label>
          </div>
        </details>

        <button className="button button-dark wide filter-apply">Apply filters</button>
        {active && <Link href={action} className="reset-link">Clear all filters</Link>}
      </form>
    </aside>
  );
}
