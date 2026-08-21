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
    {/* ──── HERO — Urgency-driven, inspired by BatteryWale / ExideCare ──── */}
    <section className="battery-hero"><div className="battery-hero-pattern"/><div className="battery-hero-copy"><Eyebrow>BENGALURU&apos;S #1 BATTERY REPLACEMENT</Eyebrow><h1>Dead battery?<br/><em>We&apos;ll be there<br/>in 2 hours.</em></h1><p>Genuine car, inverter, two-wheeler and solar batteries with doorstep delivery, free installation and old battery exchange — pay only after your vehicle starts.</p><div className="hero-actions"><Link className="button button-lime" href="/battery-finder">Find the right fit <Icon name="arrow"/></Link></div><div className="hero-proof"><div className="avatars"><i>PR</i><i>AK</i><i>SM</i><i>VN</i></div><div><strong>12,500+</strong> batteries installed across Bengaluru<br/>Rated <strong>4.8★</strong> by customers</div></div></div><div className="battery-hero-product"><img className="hero-photo" src="/images/hero-technician.jpg" alt="BatteryBooking technician installing a car battery at customer doorstep in Bengaluru" loading="eager"/><div className="hero-floating battery-float-one"><Icon name="shield" size={18}/><div><b>36M Free + 30M Pro-Rata</b><small>warranty breakdown</small></div></div><div className="hero-floating battery-float-two"><Icon name="check" size={18}/><div><b>Pay after installation</b><small>test it first, then pay</small></div></div><div className="hero-live"><i className="live-dot"/><span>Live technicians in Bengaluru</span></div></div></section>

    <QuickFinder/>

    {/* ──── CATEGORIES ──── */}
    <section className="content-section battery-categories"><SectionTitle eyebrow="SHOP BY BATTERY TYPE" title="The right power for every need" link="/products"/><div className="battery-category-grid">{menu.categories.slice(0, 4).map((category, i) => <Link href={`/collections/${category.slug}`} className={`battery-category category-${i}${category.imageUrl ? " has-image" : ""}`} key={category.slug} style={category.imageUrl ? { backgroundImage: `url(${encodeURI(category.imageUrl)})` } : undefined}><span>{CATEGORY_MARKS[category.slug] ?? "▱"}</span><div><h3>{category.name}</h3></div><i><Icon name="arrow" size={15}/></i></Link>)}</div></section>

    {/* ──── STATS COUNTER — inspired by Livguard / Amaron ──── */}
    <section className="stats-counter"><div><b>12,500+</b><span>Batteries installed</span></div><div><b>4.8★</b><span>Customer rating</span></div><div><b>45 min</b><span>Avg response time</span></div><div><b>100%</b><span>Genuine & certified</span></div></section>

    {/* ──── PROMISE BAR — Upgraded, inspired by BatteryWale 4-pillar strip ──── */}
    <section className="promise-bar">
      <div><Icon name="shield" size={19}/><div><b>100% genuine, always</b><small>Manufacturer-backed with paperless warranty</small></div></div>
      <div><Icon name="bolt" size={19}/><div><b>Free doorstep fitting</b><small>Trained technicians test &amp; install at your door</small></div></div>
      <div><Icon name="truck" size={19}/><div><b>2–4 hour express delivery</b><small>Same-day slots across all of Bengaluru</small></div></div>
      <div><Icon name="check" size={19}/><div><b>Pay after installation</b><small>Cash, UPI or card — only after your vehicle starts</small></div></div>
    </section>

    <section className="content-section how-it-works-section"><SectionTitle eyebrow="HOW IT WORKS" title="Battery replaced in 3 simple steps"/><div className="how-it-works"><div className="how-step"><img className="step-img" src="/images/step1-find.jpg" alt="Customer finding the right battery on their phone" loading="lazy"/><span>1</span><h3>Tell us your vehicle</h3><p>Use our finder or WhatsApp a photo of your old battery — we&apos;ll match it instantly.</p></div><div className="how-step"><img className="step-img" src="/images/step2-arrives.jpg" alt="Service van arriving at customer doorstep" loading="lazy"/><span>2</span><h3>Technician arrives</h3><p>A trained expert reaches your doorstep in 45 minutes on average across Bengaluru.</p></div><div className="how-step"><img className="step-img" src="/images/step3-pay.jpg" alt="Technician testing battery and customer paying" loading="lazy"/><span>3</span><h3>Pay after testing</h3><p>We install, test your vehicle, and you pay only when you&apos;re satisfied it works.</p></div></div></section>

    {/* ──── FEATURED PRODUCTS ──── */}
    <section className="content-section product-section"><SectionTitle eyebrow="MOST CHOSEN IN BENGALURU" title="Batteries people rely on" link="/products"/><div className="battery-product-grid">{products.slice(0, 4).map(product => <ProductCard product={product} key={product.name}/>)}</div></section>

    {/* ──── BRANDS ──── */}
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

    {/* ──── TESTIMONIALS — inspired by BatteryBhai / Livguard ──── */}
    <section className="content-section testimonial-section"><SectionTitle eyebrow="CUSTOMER STORIES" title="What Bengaluru says about us"/><div className="testimonial-grid"><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;Called at 7 AM with a dead Creta battery. Technician was at my door by 8:15. Tested everything, installed an Amaron, and I paid via UPI. Incredible service.&rdquo;</p><div className="testimonial-author"><b>Prashant R.</b><small>Hyundai Creta · Indiranagar</small></div></article><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;Finally found a battery store that shows transparent pricing. Exchange value for my old inverter battery was fair, and the new Luminous runs beautifully.&rdquo;</p><div className="testimonial-author"><b>Anitha K.</b><small>Luminous Inverter · Whitefield</small></div></article><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;My Activa wouldn&apos;t start on a Monday morning. Booked on WhatsApp, got a replacement in under an hour. Pay-after-install is a game changer.&rdquo;</p><div className="testimonial-author"><b>Suresh M.</b><small>Honda Activa 6G · Koramangala</small></div></article></div></section>

    {/* ──── EXCHANGE BANNER ──── */}
    <section className="exchange-banner"><div><Eyebrow>REPLACE, RECYCLE, REWARD</Eyebrow><h2>Your old battery<br/>still has <em>value.</em></h2><p>Exchange it when you buy a new one, get a fair instant estimate, and let us recycle it responsibly.</p><Link href="/products" className="button button-lime">Explore exchange offers <Icon name="arrow"/></Link></div><div className="exchange-visual"><img className="exchange-img" src="/images/exchange-banner.jpg" alt="Old battery being exchanged for a new battery with recycling arrows" loading="lazy"/><div><b>₹500–₹3,000</b><small>estimated exchange value</small></div></div></section>

    {/* ──── WHY BATTERYBOOKING ──── */}
    <section className="content-section confidence-section"><SectionTitle eyebrow="WHY BATTERYBOOKING" title="Battery shopping without the guesswork"/><div className="confidence-grid"><article><img className="confidence-img" src="/images/doorstep-delivery.jpg" alt="Battery being delivered at customer doorstep" loading="lazy"/><span><Icon name="truck"/></span><h3>Delivery that keeps up</h3><p>Same-day slots across Bengaluru for eligible products.</p></article><article><img className="confidence-img" src="/images/featured-car-battery.jpg" alt="Genuine premium car battery" loading="lazy"/><span><Icon name="shield"/></span><h3>Genuine, always</h3><p>Only manufacturer-backed batteries and warranties.</p></article><article><img className="confidence-img" src="/images/hero-technician.jpg" alt="Expert technician installing a battery" loading="lazy"/><span><Icon name="bolt"/></span><h3>Expert installation</h3><p>Trained technicians at your doorstep, when you need them.</p></article></div></section>

    {/* ──── GUIDES ──── */}
    <section className="content-section guide-section"><div className="guide-heading"><Eyebrow>BATTERY NOTES</Eyebrow><h2>Power, explained simply.</h2><p>Practical guides to buying, maintaining and getting more from your battery.</p><Link className="text-link" href="/blog">Read all guides <Icon name="arrow" size={16}/></Link></div><div className="guide-cards"><article><img className="guide-card-img" src="/images/battery-collection.jpg" alt="Different types of batteries for cars, inverters, two-wheelers and solar" loading="lazy"/><span>CAR CARE</span><h3>Five signs your car battery needs replacing</h3><Link href="/blog/car-battery-care">Read guide <Icon name="arrow" size={15}/></Link></article><article><img className="guide-card-img" src="/images/inverter-lifestyle.jpg" alt="Happy family at home with inverter battery backup" loading="lazy"/><span>HOME BACKUP</span><h3>How to choose the right inverter battery capacity</h3><Link href="/blog/inverter-battery-guide">Read guide <Icon name="arrow" size={15}/></Link></article></div></section>

    {/* ──── FLOATING WHATSAPP — inspired by BatteryWale ──── */}
    <a href="https://wa.me/918061004100" className="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><Icon name="whatsapp" size={26}/><span>WhatsApp us</span></a>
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



export function ContentPage({ page }: { page: string }) { const content: Record<string, [string, string, string]> = { about: ["ABOUT BATTERYBOOKING", "The dependable way to buy a battery.", "BatteryBooking is a Bengaluru-born battery store built around simple choices, clear pricing and proper installation."], contact: ["CONTACT BATTERYBOOKING", "A helpful answer is close by.", "Get advice on the right battery, an order or a warranty from our power desk."], warranty: ["WARRANTY", "Protection that keeps up with you.", "Manufacturer warranty made clear and easy to keep track of."], "shipping-returns": ["DELIVERY & RETURNS", "Straightforward from checkout to doorstep.", "How delivery, installation, old battery exchange and returns work."], faq: ["HELP CENTRE", "Questions? Let’s get you powered.", "Quick answers about fit, installation, exchange and payments."], blog: ["BATTERY NOTES", "Smarter battery ownership starts here.", "Simple practical guides for cars, homes and two-wheelers."], "privacy-policy": ["PRIVACY", "Your data stays in your control.", "A clear explanation of what we collect and why."], "terms-conditions": ["TERMS", "The fine print, in plain language.", "The terms that apply when you shop with BatteryBooking."] };
  const [eyebrow, title, intro] = content[page] || content.about;
  if (page === "faq") return <main className="content-page"><Breadcrumb items={["FAQs"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="faq-list">{["How quickly can you install a battery?", "Do you take my old battery?", "How do I find the right car battery?", "What does the warranty cover?", "Can I pay on delivery?"].map((question, i) => <details key={question} open={i === 0}><summary>{question}<Icon name="plus" size={17}/></summary><p>Our Bengaluru power team confirms compatibility and a fitting slot before every order. Eligible batteries can be delivered and installed on the same day.</p></details>)}</div></main>;
  if (page === "contact") return <main className="content-page"><Breadcrumb items={["Contact"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="contact-grid"><div className="contact-details"><div><Icon name="phone"/><span>POWER DESK</span><b>080 6100 4100</b></div><div><Icon name="pin"/><span>WORKSHOP</span><b>Indiranagar, Bengaluru 560038</b></div><div><Icon name="truck"/><span>HOURS</span><b>Mon–Sat, 9:00–19:00</b></div></div><ContactForm/></div></main>;
  if (page === "blog") { const posts = [{slug:"car-battery-care",title:"Five signs your car battery needs replacement",cat:"CAR CARE",time:"5 min read",img:"/images/blog-car-battery.jpg"},{slug:"inverter-battery-guide",title:"Choosing the right inverter battery for your home",cat:"HOME POWER",time:"7 min read",img:"/images/blog-inverter.jpg"},{slug:"battery-exchange-guide",title:"How old-battery exchange works",cat:"BUYING GUIDE",time:"6 min read",img:"/images/blog-exchange.jpg"}]; return <main className="content-page"><Breadcrumb items={["Battery notes"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="blog-grid">{posts.map((p, i) => <article key={p.slug} className={`post-card post-${i}`}><img className="post-card-img" src={p.img} alt={p.title} loading="lazy"/><span>{p.cat}</span><div><small>{p.time}</small><h2>{p.title}</h2><Link href={`/blog/${p.slug}`}>Read note <Icon name="arrow" size={15}/></Link></div></article>)}</div></main>; }
  return <main className="content-page"><Breadcrumb items={[page.replace(/-/g, " ")]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy"><h2>What this means for you</h2><p>BatteryBooking exists to make battery shopping clear and manageable. This Stage 1 page is ready for your final approved content before launch.</p><h3>Simple, transparent support</h3><p>We believe every replacement should come with clear information, a fair price and a real person to call if you need help.</p><h3>Made for everyday power</h3><p>Catalogue, delivery and warranty information will connect to live data during the functional development phase.</p></article></main>;
}

