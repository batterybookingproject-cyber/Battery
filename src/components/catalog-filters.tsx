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
};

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
      {(["q", "capacity", "minPrice", "maxPrice", "inStock"] as const).map(key =>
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
  action, capacities, state,
}: { action: string; capacities: string[]; state: FilterState }) {
  const active = Boolean(state.q || state.capacity || state.minPrice || state.maxPrice || state.inStock);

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

        {capacities.length > 0 && (
          <details open>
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
