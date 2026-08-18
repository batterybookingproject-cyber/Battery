import Link from "next/link";
import { Icon, Eyebrow, Breadcrumb, BatteryVisual, ProductCard } from "@/components/ui";
import { VehicleFinder } from "@/components/vehicle-finder";
import { SortSelect } from "@/components/sort-select";
import { collectionCategories } from "@/data/fitment";
import { getCatalogProducts, getFinderData } from "@/lib/catalog/queries";

/**
 * Catalogue listing. A server component now — products and fitment data are
 * read here and handed to the client parts as props.
 */
export async function CatalogPage({ section, slug }: { section: string; slug?: string }) {
  const title = section === "deals" ? "Battery deals, on now" : section === "brands" ? "Brands we trust" : section === "new-arrivals" ? "New arrivals" : slug ? slug.replace(/-/g, " ") : "All batteries";
  const copy = section === "deals" ? "Clear prices on genuine batteries, including exchange offers." : section === "brands" ? "Manufacturer-backed power for every car, ride and home." : "Find a reliable battery for every everyday power need.";
  const fitCategory = section === "collections" && slug ? collectionCategories[slug] : undefined;

  const [products, finder] = await Promise.all([
    getCatalogProducts({ categorySlug: section === "collections" ? slug : undefined }),
    getFinderData(),
  ]);
  const fitConfig = fitCategory ? finder.categories[fitCategory] : undefined;

  const browse = <>
    {fitConfig && <div className="fitment-or"><span>or browse the full range</span></div>}
    <div className="catalog-toolbar"><button><Icon name="filter" size={15}/> Filters</button><span><b>{products.length} products</b> ready for Bengaluru</span><SortSelect/></div>
    <div className="catalog-layout"><aside><b>Filter by</b>{["Battery type", "Brand", "Capacity", "Price"].map((item, i) => <details key={item} open={i === 0}><summary>{item}<Icon name="plus" size={14}/></summary>{i === 0 && <div><label><input type="checkbox"/> Car battery</label><label><input type="checkbox"/> Inverter battery</label><label><input type="checkbox"/> Two-wheeler battery</label><label><input type="checkbox"/> Solar battery</label></div>}</details>)}</aside><div className="battery-product-grid catalog-products">{products.map(product => <ProductCard key={product.name} product={product}/>)}</div></div>
  </>;

  return <main className="page-wrap">
    <Breadcrumb items={[section === "collections" ? "Shop" : section, title]}/>
    <section className="catalog-hero"><div><Eyebrow>{section === "deals" ? "LIMITED TIME OFFERS" : "BATTERY CATALOGUE"}</Eyebrow><h1>{title}</h1><p>{copy}</p></div><BatteryVisual tone={section === "deals" ? "orange" : "olive"} compact/></section>
    {section === "brands" && !slug
      ? <div className="brand-directory">{["Amaron", "Exide", "Luminous", "SF Sonic", "Bosch", "Livguard", "Okaya", "Varta"].map((brand, i) => <Link href={`/brands/${brand.toLowerCase()}`} className={`brand-tile tile-${i % 5}`} key={brand}><span>{brand[0]}</span><b>{brand}</b><i>↗</i></Link>)}</div>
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
