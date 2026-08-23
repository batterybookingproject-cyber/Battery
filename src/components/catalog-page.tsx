import Link from "next/link";
import { Eyebrow, Breadcrumb, BatteryVisual, ProductCard } from "@/components/ui";
import { VehicleFinder } from "@/components/vehicle-finder";
import { CatalogToolbar, CatalogFilters, type FilterState } from "@/components/catalog-filters";
import { collectionCategories } from "@/data/fitment";
import { getCatalogProducts, getCapacityFacets, getBrandFacets, getWarrantyFacets, getVoltageFacets, getCategoryBySlug, getFinderData, type CatalogSort } from "@/lib/catalog/queries";
import { getCompareSlugs } from "@/lib/catalog/compare";
import { getMenuData } from "@/lib/catalog/suggest";

/**
 * Catalogue listing. A server component: products, facets and fitment data are
 * read here and handed to the client parts as props.
 *
 * Filters arrive as search params so every filtered view has a shareable URL.
 */
export async function CatalogPage({
  section, slug, filters = {},
}: { section: string; slug?: string; filters?: FilterState }) {
  const title = section === "deals" ? "Battery deals, on now"
    : section === "brands" ? "Brands we trust"
    : section === "new-arrivals" ? "New arrivals"
    : section === "search" ? (filters.q ? `Results for “${filters.q}”` : "Search batteries")
    : slug ? slug.replace(/-/g, " ") : "All batteries";

  const copy = section === "deals" ? "Clear prices on genuine batteries, including exchange offers."
    : section === "brands" ? "Manufacturer-backed power for every car, ride and home."
    : "Find a reliable battery for every everyday power need.";

  const fitCategory = section === "collections" && slug ? collectionCategories[slug] : undefined;
  const categorySlug = section === "collections" ? slug : undefined;
  const brandSlug = section === "brands" ? slug : undefined;

  // The URL this page's own forms submit back to.
  const action = section === "collections" && slug ? `/collections/${slug}`
    : section === "brands" && slug ? `/brands/${slug}`
    : `/${section}`;

  const effectiveBrandSlug = filters.brand || brandSlug;

  const [products, capacities, brands, warranties, voltages, finder, menu, comparing] = await Promise.all([
    getCatalogProducts({
      categorySlug,
      brandSlug: effectiveBrandSlug,
      query: filters.q,
      capacity: filters.capacity,
      minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
      maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
      inStockOnly: filters.inStock === "1",
      warrantyMonths: filters.warranty ? Number(filters.warranty) : undefined,
      voltage: filters.voltage,
      sort: (filters.sort as CatalogSort) ?? "featured",
    }),
    getCapacityFacets(categorySlug),
    getBrandFacets(categorySlug),
    getWarrantyFacets(categorySlug),
    getVoltageFacets(categorySlug),
    getFinderData(),
    getMenuData(),
    getCompareSlugs(),
  ]);

  const fitConfig = fitCategory ? finder.categories[fitCategory] : undefined;
  const filtered = Boolean(filters.q || filters.capacity || filters.minPrice || filters.maxPrice || filters.inStock || filters.brand || filters.warranty || filters.voltage);

  // Fetch category banner image uploaded via admin panel.
  const categoryInfo = categorySlug ? await getCategoryBySlug(categorySlug) : null;
  const heroImage = categoryInfo?.image_url;
  const heroStyle = heroImage
    ? { background: `linear-gradient(90deg,#111827ee 0%,#111827cc 35%,#11182766 60%,#11182722 80%,transparent 100%),url('${heroImage}') center/cover,#111827` }
    : undefined;

  const browse = <>
    {fitConfig && <div className="fitment-or"><span>or browse the full range</span></div>}
    <CatalogToolbar action={action} count={products.length} state={filters}/>
    <div className="catalog-layout">
      <CatalogFilters action={action} capacities={capacities} brands={brands} warranties={warranties} voltages={voltages} state={filters}/>
      {products.length === 0 ? (
        // An empty catalogue and an over-narrow filter need different advice.
        filtered ? (
          <div className="account-empty">
            <span>⌁</span>
            <h2>Nothing matches those filters</h2>
            <p>Try a wider price range, or clear the filters to see the full range.</p>
            <Link className="button button-dark" href={action}>Clear filters</Link>
          </div>
        ) : (
          <div className="account-empty">
            <span>⌁</span>
            <h2>No batteries here yet</h2>
            <p>Products appear as soon as they are published from the admin panel.</p>
          </div>
        )
      ) : (
        <div className="battery-product-grid catalog-products">
          {products.map(product => (
            <ProductCard key={product.slug} product={product} comparing={comparing.includes(product.slug)}/>
          ))}
        </div>
      )}
    </div>
  </>;

  return <main className="page-wrap">
    <Breadcrumb items={[section === "collections" ? "Shop" : section, title]}/>
    <section className={`catalog-hero${slug ? ` hero-${slug}` : ""}`} style={heroStyle}>
      <div>
        <Eyebrow>{section === "deals" ? "LIMITED TIME OFFERS" : "BATTERY CATALOGUE"}</Eyebrow>
        <h1>{title}</h1><p>{copy}</p>
      </div>
    </section>
    {section === "brands" && !slug
      ? menu.brands.length === 0
        ? <div className="account-empty"><span>⌁</span><h2>No brands yet</h2><p>Brands appear here once they are added in the admin panel.</p></div>
        : <div className="brand-directory">{menu.brands.map((brand, i) => <Link href={`/brands/${brand.slug}`} className={`brand-tile tile-${i % 5}`} key={brand.slug}><span>{brand.name[0]}</span><b>{brand.name}</b><i>↗</i></Link>)}</div>
      : fitCategory && fitConfig
        ? <>
            <div className="fitment-intro">
              <Eyebrow>CHECK FITMENT FIRST</Eyebrow>
              <h2>Find the battery that actually fits.</h2>
              <p>Pick your {fitConfig.makeStep.toLowerCase()} and {fitConfig.modelStep.toLowerCase()} — we will narrow this catalogue to the batteries built for it.</p>
            </div>
            <VehicleFinder
              key={fitCategory}
              lockedCategory={fitCategory}
              categories={finder.categories}
              batteries={finder.batteries}
              groupSpec={finder.groupSpec}
            >{browse}</VehicleFinder>
          </>
        : browse}
  </main>;
}
