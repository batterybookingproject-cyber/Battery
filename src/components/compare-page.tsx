import Link from "next/link";
import { Fragment } from "react";
import { Icon, Eyebrow, Breadcrumb, BatteryVisual } from "@/components/ui";
import { ClearCompare, ComparePicker, RemoveFromCompare } from "@/components/compare-controls";
import { getCompareProducts } from "@/lib/catalog/queries";
import { getCompareSlugs, COMPARE_LIMIT } from "@/lib/catalog/compare";
import type { CompareProduct } from "@/lib/catalog/mappers";

/**
 * Side-by-side comparison (documentation section 8.3).
 *
 * A server component: the list is a cookie of slugs and every figure in the
 * table is re-read from the catalogue here, so a battery that changed price or
 * went out of stock while it sat on the list shows its current state.
 */
type Row = {
  label: string;
  values: string[];
  /** Column holding the single best figure, or -1 when there is nothing to call. */
  best: number;
};

/**
 * The one column worth pointing at. A tie highlights nothing — marking two
 * "best" prices tells the reader less than marking neither — and a figure of
 * zero means "not recorded", so it never wins.
 */
function bestOf(figures: number[], prefer: "min" | "max"): number {
  const usable = figures.map((value, index) => ({ value, index })).filter(f => f.value > 0);
  if (usable.length < 2) return -1;

  const target = prefer === "min"
    ? Math.min(...usable.map(f => f.value))
    : Math.max(...usable.map(f => f.value));

  const winners = usable.filter(f => f.value === target);
  return winners.length === 1 ? winners[0].index : -1;
}

function buildRows(products: CompareProduct[]): Row[] {
  const rows: Row[] = [
    {
      label: "Price",
      values: products.map(p => p.price),
      best: bestOf(products.map(p => p.priceValue), "min"),
    },
  ];

  // Only worth a row when at least one battery actually carries a core charge.
  if (products.some(p => p.coreCharge > 0)) {
    rows.push({
      label: "Without old battery",
      values: products.map(p => p.priceWithoutExchange),
      best: -1,
    });
  }

  rows.push(
    { label: "Brand", values: products.map(p => p.brand || "—"), best: -1 },
    { label: "Type", values: products.map(p => p.category), best: -1 },
    {
      label: "Capacity",
      values: products.map(p => p.spec || "—"),
      best: bestOf(products.map(p => p.capacityAh), "max"),
    },
    {
      label: "Warranty",
      values: products.map(p => p.warranty),
      best: bestOf(products.map(p => p.warrantyMonths), "max"),
    },
    { label: "Availability", values: products.map(p => p.stockLabel), best: -1 },
  );

  // Whatever else these batteries are described with — voltage, case, terminal
  // layout — gets its own row, in the order the catalogue lists it. Capacity is
  // skipped because it already has one above.
  const specKeys: string[] = [];
  for (const product of products) {
    for (const spec of product.specs) {
      if (spec.key !== "Capacity" && !specKeys.includes(spec.key)) specKeys.push(spec.key);
    }
  }
  for (const key of specKeys) {
    rows.push({
      label: key,
      values: products.map(p => p.specs.find(s => s.key === key)?.value ?? "—"),
      best: -1,
    });
  }

  rows.push(
    { label: "Installation", values: products.map(() => "Included"), best: -1 },
    {
      label: "Exchange",
      values: products.map(p => (p.coreCharge > 0 ? "Available" : "Not applicable")),
      best: -1,
    },
  );

  return rows;
}

export async function ComparePage() {
  const slugs = await getCompareSlugs();
  const products = await getCompareProducts(slugs);
  const remaining = COMPARE_LIMIT - products.length;

  const head = <>
    <Breadcrumb items={["Compare batteries"]}/>
    <section className="page-head">
      <Eyebrow>MAKE A CLEAR CHOICE</Eyebrow>
      <h1>Compare batteries,<br/><em>side by side.</em></h1>
      <p>Review capacity, warranty and fit in one simple place.</p>
    </section>
  </>;

  if (products.length === 0) {
    return <main className="page-wrap">
      {head}
      <div className="compare-empty">
        <span>⌁</span>
        <h2>Nothing to compare yet</h2>
        <p>
          Add up to {COMPARE_LIMIT} batteries with the <b>Add to compare</b> button on any
          product, or search for one right here.
        </p>
        <ComparePicker selected={[]} remaining={COMPARE_LIMIT}/>
        <Link className="button button-dark" href="/products">Browse all batteries <Icon name="arrow" size={15}/></Link>
      </div>
    </main>;
  }

  const rows = buildRows(products);

  // Every column is one grid track, and the add-a-battery panel takes the last
  // one until the list is full. Cells are emitted row by row so a value that
  // wraps grows its whole row rather than knocking one column out of step.
  const columns = `var(--compare-label, 160px) repeat(${products.length}, minmax(150px, 280px))`
    + (remaining > 0 ? " var(--compare-add, 190px)" : "");

  return <main className="page-wrap">
    {head}

    <div className="compare-scroll">
      <div className="compare-grid" style={{ gridTemplateColumns: columns }}>
        <div className="compare-header">
          <span>Comparing {products.length} of {COMPARE_LIMIT}</span>
          <h3>Specifications</h3>
        </div>

        {products.map(product => (
          <div className={`compare-heading ${product.tone}`} key={product.slug}>
            <RemoveFromCompare slug={product.slug} name={product.name}/>
            <span className={`compare-thumb${product.image ? " has-photo" : ""}`}>
              {/* The uploaded photo replaces the illustration, never sits on top of it. */}
              {product.image
                ? <img className="product-photo" src={product.image} alt={product.imageAlt} loading="lazy"/>
                : <BatteryVisual tone={product.tone} compact/>}
            </span>
            <small>{product.category}</small>
            <h3><Link href={`/products/${product.slug}`}>{product.name}</Link></h3>
          </div>
        ))}

        {remaining > 0 && (
          <div
            className="compare-add"
            style={{ gridColumn: products.length + 2, gridRow: `1 / span ${rows.length + 2}` }}
          >
            <Icon name="plus" size={18}/>
            <b>Add a battery</b>
            <ComparePicker selected={slugs} remaining={remaining}/>
          </div>
        )}

        {rows.map(row => (
          <Fragment key={row.label}>
            <b className="compare-label">{row.label}</b>
            {row.values.map((value, index) => (
              <span
                className={`compare-cell${index === row.best ? " best" : ""}`}
                key={`${row.label}-${products[index].slug}`}
              >
                {value}
                {index === row.best && <i>Best</i>}
              </span>
            ))}
          </Fragment>
        ))}

        <b className="compare-label"/>
        {products.map(product => (
          <span className="compare-cell compare-cta-cell" key={`cta-${product.slug}`}>
            <Link className="button button-dark" href={`/products/${product.slug}`}>
              View details <Icon name="arrow" size={14}/>
            </Link>
          </span>
        ))}
      </div>
    </div>

    <div className="compare-foot">
      <div className="compare-cta">
        <span><Icon name="bolt" size={16}/></span>
        <div>
          <b>Not sure which one fits your vehicle?</b>
          <p>The battery finder narrows the range to the batteries built for your exact model.</p>
        </div>
        <Link href="/battery-finder">Open the finder <Icon name="arrow" size={14}/></Link>
      </div>
      <ClearCompare/>
    </div>
  </main>;
}
