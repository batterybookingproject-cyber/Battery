import Link from "next/link";
import { Icon, Eyebrow, SectionTitle, Breadcrumb, BatteryVisual, InfoCard, ProductCard } from "@/components/ui";
import { VehicleFinder } from "@/components/vehicle-finder";
import { getCatalogProducts, getFeaturedProducts, getFinderData } from "@/lib/catalog/queries";
import { getMenuData } from "@/lib/catalog/suggest";
import { QuickFinder } from "@/components/chrome/quick-finder";
import { ContactForm } from "@/components/contact-form";

// Symbol per category slug: presentation, not data.
const CATEGORY_MARKS: Record<string, string> = {
  "car-batteries": "▱", "inverter-batteries": "⌂",
  "two-wheeler-batteries": "◉", "solar-batteries": "☼",
};

export async function HomePage() {
  const [products, menu] = await Promise.all([getFeaturedProducts(4), getMenuData()]);
  return <main>
    <section className="battery-hero"><div className="battery-hero-pattern"/><div className="battery-hero-copy"><Eyebrow>BATTERY REPLACEMENT, MADE EASY</Eyebrow><h1>Power that<br/><em>shows up.</em></h1><p>Shop genuine car, inverter, two-wheeler and solar batteries with clear prices, doorstep delivery and certified installation.</p><div className="hero-actions"><Link className="button button-lime" href="/products">Shop batteries <Icon name="arrow"/></Link><Link className="button button-ghost" href="/battery-finder">Find the right fit</Link></div></div><div className="battery-hero-product"><div className="hero-sun"/><div className="hero-rings"/><BatteryVisual/><div className="hero-floating battery-float-one"><Icon name="shield" size={18}/><div><b>Up to 66 months</b><small>manufacturer warranty</small></div></div><div className="hero-floating battery-float-two"><Icon name="truck" size={18}/><div><b>Installed today</b><small>in Bengaluru</small></div></div><span className="hero-product-label">BUILT FOR<br/>EVERYDAY POWER</span></div></section>
    <QuickFinder/>

    {/* The four things that actually close a battery sale, stated once and
        early. They were previously two small checks inside the hero. */}
    <section className="promise-bar">
      <div><Icon name="shield" size={19}/><div><b>Genuine, with warranty</b><small>Manufacturer-backed, never refurbished</small></div></div>
      <div><Icon name="bolt" size={19}/><div><b>Fitted by our team</b><small>Installation included, not an add-on</small></div></div>
      <div><Icon name="truck" size={19}/><div><b>Delivered to your door</b><small>Same-day slots across Bengaluru</small></div></div>
      <div><Icon name="check" size={19}/><div><b>Old battery taken back</b><small>Its value comes off your price</small></div></div>
    </section>
    <section className="content-section battery-categories"><SectionTitle eyebrow="SHOP BY BATTERY TYPE" title="The right power for every need" link="/products"/><div className="battery-category-grid">{menu.categories.slice(0, 4).map((category, i) => <Link href={`/collections/${category.slug}`} className={`battery-category category-${i}${category.imageUrl ? " has-image" : ""}`} key={category.slug} style={category.imageUrl ? { backgroundImage: `url(${encodeURI(category.imageUrl)})` } : undefined}><span>{CATEGORY_MARKS[category.slug] ?? "▱"}</span><div><h3>{category.name}</h3></div><i><Icon name="arrow" size={15}/></i></Link>)}</div></section>
    <section className="content-section product-section"><SectionTitle eyebrow="MOST CHOSEN IN BENGALURU" title="Batteries people rely on" link="/products"/><div className="battery-product-grid">{products.slice(0, 4).map(product => <ProductCard product={product} key={product.name}/>)}</div></section>
    {menu.brands.length > 0 && (
      <section className="content-section brand-section">
        <SectionTitle eyebrow="BRANDS WE CARRY" title="Names you already trust" link="/products"/>
        <div className="brand-wall">
          {menu.brands.map(brand => (
            <Link href={`/products?brand=${brand.slug}`} key={brand.slug}>{brand.name}</Link>
          ))}
        </div>
      </section>
    )}

    <section className="exchange-banner"><div><Eyebrow>REPLACE, RECYCLE, REWARD</Eyebrow><h2>Your old battery<br/>still has <em>value.</em></h2><p>Exchange it when you buy a new one, get a fair instant estimate, and let us recycle it responsibly.</p><Link href="/products" className="button button-lime">Explore exchange offers <Icon name="arrow"/></Link></div><div className="exchange-visual"><span className="exchange-loop">↻</span><BatteryVisual tone="orange"/><div><b>₹500–₹3,000</b><small>estimated exchange value</small></div></div></section>
    <section className="content-section confidence-section"><SectionTitle eyebrow="WHY VOLTLOOP" title="Battery shopping without the guesswork"/><div className="confidence-grid"><InfoCard icon="truck" title="Delivery that keeps up" text="Same-day slots across Bengaluru for eligible products."/><InfoCard icon="shield" title="Genuine, always" text="Only manufacturer-backed batteries and warranties."/><InfoCard icon="bolt" title="Expert installation" text="Trained technicians at your doorstep, when you need them."/></div></section>
    <section className="content-section guide-section"><div className="guide-heading"><Eyebrow>BATTERY NOTES</Eyebrow><h2>Power, explained simply.</h2><p>Practical guides to buying, maintaining and getting more from your battery.</p><Link className="text-link" href="/blog">Read all guides <Icon name="arrow" size={16}/></Link></div><div className="guide-cards"><article><span>CAR CARE</span><h3>Five signs your car battery needs replacing</h3><Link href="/blog/car-battery-care">Read guide <Icon name="arrow" size={15}/></Link></article><article><span>HOME BACKUP</span><h3>How to choose the right inverter battery capacity</h3><Link href="/blog/inverter-battery-guide">Read guide <Icon name="arrow" size={15}/></Link></article></div></section>
  </main>;
}

export async function FinderPage() {
  const finder = await getFinderData();
  return <main className="finder-page">
    <Breadcrumb items={["Battery finder"]}/>
    <section className="finder-page-intro">
      <Eyebrow>THE NO-GUESSWORK FINDER</Eyebrow>
      <h1>Find the battery<br/><em>built for you.</em></h1>
      <p>Pick what needs power, choose the brand, then the exact model — we will show only the batteries that actually fit.</p>
    </section>
    <VehicleFinder categories={finder.categories} batteries={finder.batteries} groupSpec={finder.groupSpec}/>
  </main>;
}

export async function ComparePage() { const products = await getCatalogProducts({ limit: 3 }); return <main className="page-wrap"><Breadcrumb items={["Compare batteries"]}/><section className="page-head"><Eyebrow>MAKE A CLEAR CHOICE</Eyebrow><h1>Compare batteries,<br/><em>side by side.</em></h1><p>Review capacity, warranty and fit in one simple place.</p></section><div className="compare-grid"><div className="compare-labels"><div className="compare-header"><span>Compare up to four</span><h3>Specifications</h3></div>{["Price", "Capacity", "Type", "Warranty", "Installation", "Exchange"].map(label => <b key={label}>{label}</b>)}</div>{products.slice(0, 3).map(product => <div className="compare-product" key={product.name}><div className={`compare-heading ${product.tone}`}><button aria-label="Remove product"><Icon name="close" size={14}/></button><BatteryVisual tone={product.tone} compact/><small>{product.category}</small><h3>{product.name}</h3></div><strong>{product.price}</strong><span>{product.spec}</span><span>{product.category}</span><span>{product.warranty}</span><span>Included</span><span>Available</span></div>)}</div></main>; }



export function ContentPage({ page }: { page: string }) { const content: Record<string, [string, string, string]> = { about: ["ABOUT VOLTLOOP", "The dependable way to buy a battery.", "Voltloop is a Bengaluru-born battery store built around simple choices, clear pricing and proper installation."], contact: ["CONTACT VOLTLOOP", "A helpful answer is close by.", "Get advice on the right battery, an order or a warranty from our power desk."], warranty: ["WARRANTY", "Protection that keeps up with you.", "Manufacturer warranty made clear and easy to keep track of."], "shipping-returns": ["DELIVERY & RETURNS", "Straightforward from checkout to doorstep.", "How delivery, installation, old battery exchange and returns work."], faq: ["HELP CENTRE", "Questions? Let’s get you powered.", "Quick answers about fit, installation, exchange and payments."], blog: ["BATTERY NOTES", "Smarter battery ownership starts here.", "Simple practical guides for cars, homes and two-wheelers."], "privacy-policy": ["PRIVACY", "Your data stays in your control.", "A clear explanation of what we collect and why."], "terms-conditions": ["TERMS", "The fine print, in plain language.", "The terms that apply when you shop with Voltloop."] };
  const [eyebrow, title, intro] = content[page] || content.about;
  if (page === "faq") return <main className="content-page"><Breadcrumb items={["FAQs"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="faq-list">{["How quickly can you install a battery?", "Do you take my old battery?", "How do I find the right car battery?", "What does the warranty cover?", "Can I pay on delivery?"].map((question, i) => <details key={question} open={i === 0}><summary>{question}<Icon name="plus" size={17}/></summary><p>Our Bengaluru power team confirms compatibility and a fitting slot before every order. Eligible batteries can be delivered and installed on the same day.</p></details>)}</div></main>;
  if (page === "contact") return <main className="content-page"><Breadcrumb items={["Contact"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="contact-grid"><div className="contact-details"><div><Icon name="phone"/><span>POWER DESK</span><b>080 6100 4100</b></div><div><Icon name="pin"/><span>WORKSHOP</span><b>Indiranagar, Bengaluru 560038</b></div><div><Icon name="truck"/><span>HOURS</span><b>Mon–Sat, 9:00–19:00</b></div></div><ContactForm/></div></main>;
  if (page === "blog") return <main className="content-page"><Breadcrumb items={["Battery notes"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="blog-grid">{["Five signs your car battery needs replacement", "Choosing the right inverter battery for your home", "How old-battery exchange works"].map((title, i) => <article key={title} className={`post-card post-${i}`}><span>{i === 0 ? "CAR CARE" : i === 1 ? "HOME POWER" : "BUYING GUIDE"}</span><div><small>{5 + i * 2} min read</small><h2>{title}</h2><Link href={`/blog/${i + 1}`}>Read note <Icon name="arrow" size={15}/></Link></div></article>)}</div></main>;
  return <main className="content-page"><Breadcrumb items={[page.replace(/-/g, " ")]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy"><h2>What this means for you</h2><p>Voltloop exists to make battery shopping clear and manageable. This Stage 1 page is ready for your final approved content before launch.</p><h3>Simple, transparent support</h3><p>We believe every replacement should come with clear information, a fair price and a real person to call if you need help.</p><h3>Made for everyday power</h3><p>Catalogue, delivery and warranty information will connect to live data during the functional development phase.</p></article></main>;
}

