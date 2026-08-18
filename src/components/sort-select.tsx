"use client";

import { useState } from "react";

/**
 * The catalogue sort control. Split out of CatalogPage so that page can stay a
 * server component and prerender (documentation section 5.1) — this is the
 * only part of it that needs client state.
 */
export function SortSelect() {
  const [sort, setSort] = useState("Featured");
  return (
    <label>Sort <select value={sort} onChange={e => setSort(e.target.value)}>
      <option>Featured</option>
      <option>Price: low to high</option>
      <option>Best rated</option>
    </select></label>
  );
}
