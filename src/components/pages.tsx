import Link from "next/link";
import { Icon, Eyebrow, SectionTitle, Breadcrumb } from "@/components/ui";
import { VehicleFinder } from "@/components/vehicle-finder";
import { getFinderData, getCategoryImages } from "@/lib/catalog/queries";
import { getMenuData } from "@/lib/catalog/suggest";
import { QuickFinder } from "@/components/chrome/quick-finder";
import { ContactForm } from "@/components/contact-form";
import { HomeMotion } from "@/components/chrome/home-motion";
import { collectionCategories } from "@/data/fitment";
import { slugify } from "@/lib/format";

// Symbol per category slug: presentation, not data.
const CATEGORY_MARKS: Record<string, string> = {
  "car-batteries": "▱", "inverter-batteries": "⌂",
  "two-wheeler-batteries": "◉", "solar-batteries": "☼",
};

export async function HomePage() {
  const [menu] = await Promise.all([getMenuData()]);
  return <main className="home-page" data-home>
    <HomeMotion/>
    <section className="battery-hero">
      <div className="battery-hero-pattern"/>
      <div className="battery-hero-copy">
        <Eyebrow>DOORSTEP BATTERY REPLACEMENT</Eyebrow>
        <h1>Power, <em>without the pause.</em></h1>
        <p>Find the right battery, choose a time, and let a trained technician take care of the rest — at your doorstep.</p>
        <div className="hero-actions">
          <Link className="button button-lime" href="/battery-finder">Find your exact fit <Icon name="arrow"/></Link>
          <Link className="button button-quiet" href="#how-it-works">How it works</Link>
        </div>
        <div className="hero-metrics" aria-label="BatteryBooking service highlights">
          <div><strong>45 min</strong><span>Average arrival</span></div>
          <div><strong>4.8/5</strong><span>Customer rating</span></div>
          <div><strong>12,500+</strong><span>Installations</span></div>
        </div>
      </div>

      <div className="mobile-only-finder">
        <QuickFinder/>
      </div>

      <div className="battery-hero-product">
        <img className="hero-photo" src="/images/hero-service-v2.png" alt="Technician replacing a car battery at a customer's doorstep" loading="eager"/>
      </div>
    </section>

    <div className="desktop-only-finder">
      <QuickFinder/>
    </div>

    <section className="content-section battery-categories" data-reveal><SectionTitle eyebrow="SHOP BY BATTERY TYPE" title="The right power for every need" link="/battery-finder"/><div className="battery-category-grid">{menu.categories.slice(0, 4).map((category, i) => <Link href={`/battery-finder/${encodeURIComponent(category.slug)}`} className={`battery-category category-${i}${category.imageUrl ? " has-image" : ""}`} key={category.slug} style={category.imageUrl ? { backgroundImage: `url(${encodeURI(category.imageUrl)})` } : undefined}><span>{CATEGORY_MARKS[category.slug] ?? "▱"}</span><div><h3>{category.name}</h3></div><i><Icon name="arrow" size={15}/></i></Link>)}</div></section>

    <section className="stats-counter" data-reveal><div><b>12,500+</b><span>Batteries installed</span></div><div><b>4.8★</b><span>Customer rating</span></div><div><b>45 min</b><span>Avg response time</span></div><div><b>100%</b><span>Genuine & certified</span></div></section>

    <section className="promise-bar" data-reveal>
      <div><Icon name="shield" size={19}/><div><b>100% genuine, always</b><small>Manufacturer-backed with paperless warranty</small></div></div>
      <div><Icon name="bolt" size={19}/><div><b>Free doorstep fitting</b><small>Trained technicians test &amp; install at your door</small></div></div>
      <div><Icon name="truck" size={19}/><div><b>2–4 hour express delivery</b><small>Same-day slots across all of Bengaluru</small></div></div>
      <div><Icon name="check" size={19}/><div><b>Pay after installation</b><small>Cash, UPI or card — only after your vehicle starts</small></div></div>
    </section>

    <section className="content-section how-it-works-section" id="how-it-works" data-reveal><SectionTitle eyebrow="HOW IT WORKS" title="Battery replaced in three clear steps"/><div className="how-it-works"><div className="how-step"><img className="step-img" src="/images/step1-find.jpg" alt="Customer finding the right battery on their phone" loading="lazy"/><span>01</span><h3>Tell us what needs power</h3><p>Use the finder or send a photo of your old battery. We check the fit before you pay.</p></div><div className="how-step"><img className="step-img" src="/images/step2-arrives.jpg" alt="Service van arriving at customer doorstep" loading="lazy"/><span>02</span><h3>Choose a convenient slot</h3><p>A trained technician arrives with the right battery and everything needed to install it.</p></div><div className="how-step"><img className="step-img" src="/images/step3-pay.jpg" alt="Technician testing battery and customer paying" loading="lazy"/><span>03</span><h3>We install and test</h3><p>We test the fit, complete the installation, and collect payment only when it&apos;s working.</p></div></div></section>


    {menu.brands.length > 0 && (
      <section className="content-section brand-section" data-reveal>
        <SectionTitle eyebrow="BRANDS WE CARRY" title="Names you already trust" link="/products"/>
        <div className="brand-wall">
          {menu.brands.map(brand => (
            <Link href={`/products?brand=${brand.slug}`} key={brand.slug}>{brand.name}</Link>
          ))}
        </div>
      </section>
    )}

    <section className="content-section testimonial-section" data-reveal><SectionTitle eyebrow="CUSTOMER STORIES" title="What Bengaluru says about us"/><div className="testimonial-grid"><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;Called at 7 AM with a dead Creta battery. Technician was at my door by 8:15. Tested everything, installed an Amaron, and I paid via UPI. Incredible service.&rdquo;</p><div className="testimonial-author"><b>Prashant R.</b><small>Hyundai Creta · Indiranagar</small></div></article><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;Finally found a battery store that shows transparent pricing. Exchange value for my old inverter battery was fair, and the new Luminous runs beautifully.&rdquo;</p><div className="testimonial-author"><b>Anitha K.</b><small>Luminous Inverter · Whitefield</small></div></article><article className="testimonial-card"><div className="testimonial-stars"><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/><Icon name="star" size={14}/></div><p>&ldquo;My Activa wouldn&apos;t start on a Monday morning. Booked on WhatsApp, got a replacement in under an hour. Pay-after-install is a game changer.&rdquo;</p><div className="testimonial-author"><b>Suresh M.</b><small>Honda Activa 6G · Koramangala</small></div></article></div></section>

    <section className="exchange-banner" data-reveal><div><Eyebrow>REPLACE, RECYCLE, REWARD</Eyebrow><h2>Your old battery<br/>still has <em>value.</em></h2><p>Exchange it when you buy a new one, get a fair instant estimate, and let us recycle it responsibly.</p><Link href="/products" className="button button-lime">Explore exchange offers <Icon name="arrow"/></Link></div><div className="exchange-visual"><img className="exchange-img" src="/images/exchange-banner.jpg" alt="Old battery being exchanged for a new battery with recycling arrows" loading="lazy"/><div><b>₹500–₹3,000</b><small>estimated exchange value</small></div></div></section>

    <section className="content-section confidence-section" data-reveal><SectionTitle eyebrow="WHY BATTERYBOOKING" title="Battery shopping without the guesswork"/><div className="confidence-grid"><article><img className="confidence-img" src="/images/doorstep-delivery.jpg" alt="Battery being delivered at customer doorstep" loading="lazy"/><span><Icon name="truck"/></span><h3>Delivery that keeps up</h3><p>Same-day slots across Bengaluru for eligible products.</p></article><article><img className="confidence-img" src="/images/featured-car-battery.jpg" alt="Genuine premium car battery" loading="lazy"/><span><Icon name="shield"/></span><h3>Genuine, always</h3><p>Only manufacturer-backed batteries and warranties.</p></article><article><img className="confidence-img" src="/images/hero-technician.jpg" alt="Expert technician installing a battery" loading="lazy"/><span><Icon name="bolt"/></span><h3>Expert installation</h3><p>Trained technicians at your doorstep, when you need them.</p></article></div></section>

    <section className="content-section guide-section" data-reveal><div className="guide-heading"><Eyebrow>BATTERY NOTES</Eyebrow><h2>Power, explained simply.</h2><p>Practical guides to buying, maintaining and getting more from your battery.</p><Link className="text-link" href="/blog">Read all guides <Icon name="arrow" size={16}/></Link></div><div className="guide-cards"><article><img className="guide-card-img" src="/images/battery-collection.jpg" alt="Different types of batteries for cars, inverters, two-wheelers and solar" loading="lazy"/><span>CAR CARE</span><h3>Five signs your car battery needs replacing</h3><Link href="/blog/car-battery-care">Read guide <Icon name="arrow" size={15}/></Link></article><article><img className="guide-card-img" src="/images/inverter-lifestyle.jpg" alt="Happy family at home with inverter battery backup" loading="lazy"/><span>HOME BACKUP</span><h3>How to choose the right inverter battery capacity</h3><Link href="/blog/inverter-battery-guide">Read guide <Icon name="arrow" size={15}/></Link></article></div></section>

    <a href="https://wa.me/919113087422" className="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><Icon name="whatsapp" size={26}/><span>WhatsApp us</span></a>
  </main>;
}

export async function FinderPage({ selectedCategorySlug }: { selectedCategorySlug?: string } = {}) {
  const [finder, categoryImages] = await Promise.all([
    getFinderData(),
    getCategoryImages(),
  ]);
  // Map DB category name to image URL so VehicleFinder can display it.
  const imageMap: Record<string, string | null> = {};
  for (const cat of categoryImages) {
    if (cat.image_url) imageMap[cat.name] = cat.image_url;
  }
  const requestedCategory = selectedCategorySlug?.trim();
  const selectedCategory = requestedCategory
    ? categoryImages.find(category => category.slug === requestedCategory)?.name
      ?? collectionCategories[requestedCategory]
      ?? Object.keys(finder.categories).find(category => slugify(category) === requestedCategory)
    : undefined;
  const lockedCategory = selectedCategory && finder.categories[selectedCategory] ? selectedCategory : undefined;
  return <main className="finder-page">
    <Breadcrumb items={["Battery finder"]}/>
    <section className="finder-page-intro">
      <Eyebrow>THE NO-GUESSWORK FINDER</Eyebrow>
      <h1>Find the battery<br/><em>built for you.</em></h1>
      <p>Pick what needs power, choose the brand, then the exact model — we will show only the batteries that actually fit.</p>
    </section>
    <VehicleFinder categories={finder.categories} batteries={finder.batteries} groupSpec={finder.groupSpec} lockedCategory={lockedCategory} categoryImages={imageMap}/>
  </main>;
}

export function ContentPage({ page }: { page: string }) { const content: Record<string, [string, string, string]> = { about: ["ABOUT BATTERYBOOKING", "The dependable way to buy a battery.", "BatteryBooking is a Bengaluru-born battery store built around simple choices, clear pricing and proper installation."], contact: ["CONTACT BATTERYBOOKING", "A helpful answer is close by.", "Get advice on the right battery, an order or a warranty from our power desk."], warranty: ["WARRANTY", "Protection that keeps up with you.", "Manufacturer warranty made clear and easy to keep track of."], "shipping-returns": ["DELIVERY & RETURNS", "Straightforward from checkout to doorstep.", "How delivery, installation, old battery exchange and returns work."], faq: ["HELP CENTRE", "Questions? Let’s get you powered.", "Quick answers about fit, installation, exchange and payments."], blog: ["BATTERY NOTES", "Smarter battery ownership starts here.", "Simple practical guides for cars, homes and two-wheelers."], "privacy-policy": ["PRIVACY", "Your data stays in your control.", "A clear explanation of what we collect and why."], "terms-conditions": ["TERMS", "The fine print, in plain language.", "The terms that apply when you shop with BatteryBooking."] };
  const [eyebrow, title, intro] = content[page] || content.about;
  if (page === "faq") return <main className="content-page"><Breadcrumb items={["FAQs"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="faq-list">{["How quickly can you install a battery?", "Do you take my old battery?", "How do I find the right car battery?", "What does the warranty cover?", "Can I pay on delivery?"].map((question, i) => <details key={question} open={i === 0}><summary>{question}<Icon name="plus" size={17}/></summary><p>Our Bengaluru power team confirms compatibility and a fitting slot before every order. Eligible batteries can be delivered and installed on the same day.</p></details>)}</div></main>;
  if (page === "contact") return <main className="content-page"><Breadcrumb items={["Contact"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="contact-grid"><div className="contact-details"><div><Icon name="phone"/><span>POWER DESK</span><b>+91 91130 87422</b></div><div><Icon name="pin"/><span>WORKSHOP</span><b>Indiranagar, Bengaluru 560038</b></div><div><Icon name="truck"/><span>HOURS</span><b>Mon–Sat, 9:00–19:00</b></div></div><ContactForm/></div></main>;
  if (page === "blog") { const posts = [{slug:"car-battery-care",title:"Five signs your car battery needs replacement",cat:"CAR CARE",time:"5 min read",img:"/images/blog-car-battery.jpg"},{slug:"inverter-battery-guide",title:"Choosing the right inverter battery for your home",cat:"HOME POWER",time:"7 min read",img:"/images/blog-inverter.jpg"},{slug:"battery-exchange-guide",title:"How old-battery exchange works",cat:"BUYING GUIDE",time:"6 min read",img:"/images/blog-exchange.jpg"}]; return <main className="content-page"><Breadcrumb items={["Battery notes"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="blog-grid">{posts.map((p, i) => <article key={p.slug} className={`post-card post-${i}`}><img className="post-card-img" src={p.img} alt={p.title} loading="lazy"/><span>{p.cat}</span><div><small>{p.time}</small><h2>{p.title}</h2><Link href={`/blog/${p.slug}`}>Read note <Icon name="arrow" size={15}/></Link></div></article>)}</div></main>; }
  if (page === "about") {
    return <main className="content-page"><Breadcrumb items={["About us"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy">
      <h2>Who we are</h2>
      <p>BatteryBooking was born out of a simple observation: buying a replacement battery in Bengaluru was too complicated. We wanted to build a service where finding the right fit is instant, pricing is completely transparent, and you only pay after your vehicle is back on the road.</p>
      <h3>Our promise</h3>
      <p>Every battery we sell is 100% genuine, backed by a manufacturer warranty, and installed by trained technicians at your doorstep.</p>
    </article></main>;
  }

  if (page === "privacy-policy") {
    return <main className="content-page"><Breadcrumb items={["Privacy Policy"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy">
      <h2>Data Collection</h2>
      <p>We collect your phone number strictly for order verification and delivery coordination. We do not sell your personal data to third-party marketers.</p>
      <h3>Location Data</h3>
      <p>Your delivery address and pincode are used exclusively to check serviceability and assign the nearest installation technician.</p>
      <h3>Payment Information</h3>
      <p>All payments are processed securely by Razorpay. BatteryBooking does not store your credit card or UPI details on our servers.</p>
    </article></main>;
  }

  if (page === "terms-conditions") {
    return <main className="content-page"><Breadcrumb items={["Terms and conditions"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy">
      <h2>Ordering and Installation</h2>
      <p>By placing an order, you agree to our doorstep installation terms. Our technicians reserve the right to refuse installation if the vehicle is deemed unsafe or heavily modified.</p>
      <h3>Pricing and Old Battery Exchange</h3>
      <p>The quoted exchange value for your old battery assumes it is the same capacity as the new one. The final exchange discount will be verified by our technician on-site.</p>
    </article></main>;
  }

  if (page === "shipping-returns") {
    return <main className="content-page"><Breadcrumb items={["Shipping & returns"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy">
      <h2>Express Delivery</h2>
      <p>We offer 2–4 hour delivery slots across Bengaluru for eligible items. Deliveries operate Monday to Saturday, 10 AM to 8 PM.</p>
      <h3>Returns and Replacements</h3>
      <p>If you receive a defective battery, we will replace it within 7 days at no additional cost. Once installed, products fall under the manufacturer&apos;s warranty policy.</p>
      <h3>Cancellation</h3>
      <p>You may cancel your order at any time before the technician arrives at your location.</p>
    </article></main>;
  }

  return <main className="content-page"><Breadcrumb items={[page.replace(/-/g, " ")]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy"><h2>What this means for you</h2><p>BatteryBooking exists to make battery shopping clear and manageable. This Stage 1 page is ready for your final approved content before launch.</p><h3>Simple, transparent support</h3><p>We believe every replacement should come with clear information, a fair price and a real person to call if you need help.</p><h3>Made for everyday power</h3><p>Catalogue, delivery and warranty information will connect to live data during the functional development phase.</p></article></main>;
}
