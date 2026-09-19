export type BlogPostData = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  date: string;
  image: string;
  sections: { heading: string; body: string }[];
};

export const BLOG_POSTS: Record<string, BlogPostData> = {
  "car-battery-care": {
    slug: "car-battery-care",
    title: "Five signs your car battery needs replacement",
    excerpt: "Learn to spot the warning signs before your car leaves you stranded. A quick guide for every Bengaluru driver.",
    category: "CAR CARE",
    readTime: "5 min read",
    date: "August 15, 2026",
    image: "/images/blog-car-battery.jpg",
    sections: [
      {
        heading: "Why car batteries fail without warning",
        body: "A car battery typically lasts 3–5 years in Indian conditions, but Bengaluru's traffic, heat and frequent short trips can shorten that window significantly. Most drivers don't think about their battery until the car refuses to start — usually on a Monday morning when you're already late.\n\nThe good news? Batteries rarely die overnight. They give off subtle warning signs weeks before they fail completely. Knowing what to watch for can save you from a frustrating breakdown."
      },
      {
        heading: "1. Slow cranking when you turn the key",
        body: "If your engine takes longer than usual to start — that laboured \"rr-rr-rr\" sound — your battery is struggling to deliver enough power to the starter motor. This is often the first sign of a dying battery.\n\n**What to do:** If you notice this more than once in a week, get your battery tested. BatteryBooking offers free battery health checks at your doorstep across Bengaluru."
      },
      {
        heading: "2. Dashboard warning light",
        body: "Most modern cars have a battery-shaped warning light on the dashboard. If it stays on while driving (not just at startup), it means your charging system isn't maintaining the battery properly.\n\n**What to do:** This could indicate a failing battery or an alternator issue. A quick voltage test — which our technicians carry out during every visit — will pinpoint the problem."
      },
      {
        heading: "3. Dim headlights and electrical issues",
        body: "When your battery weakens, the first things to suffer are electrical accessories. Watch for:\n\n- Headlights that seem dimmer than usual, especially at idle\n- Power windows that move slower\n- Infotainment system rebooting randomly\n- Air conditioning blower running weaker\n\nThese symptoms get worse in traffic jams where the alternator can't charge the battery fast enough."
      },
      {
        heading: "4. Swollen battery case",
        body: "Pop open your bonnet and look at the battery. If the case looks bloated or swollen — especially on the sides — excessive heat has caused the internal plates to expand. A swollen battery is a safety risk and should be replaced immediately.\n\n**Bengaluru note:** Summers here regularly hit 35°C+, and under-bonnet temperatures can exceed 60°C. This accelerates battery wear significantly compared to cooler climates."
      },
      {
        heading: "5. The battery is more than 3 years old",
        body: "Even if everything seems fine, a battery older than 3 years in Indian conditions is living on borrowed time. Most manufacturers rate their batteries for 3–5 years under ideal conditions — and Bengaluru traffic is far from ideal.\n\n**Pro tip:** Check the manufacturing date on your battery. It's usually stamped on the top or side label. If it's approaching 3 years, proactive replacement is cheaper than an emergency call."
      },
      {
        heading: "What to do next",
        body: "If you've noticed any of these signs, don't wait for a breakdown. Use our Battery Finder to get the exact match for your car in under 30 seconds, or WhatsApp us a photo of your current battery and we'll match it instantly.\n\nAll BatteryBooking replacements include:\n- **Free doorstep delivery** across Bengaluru\n- **Professional installation** by trained technicians\n- **Old battery exchange** with fair instant value\n- **Pay after installation** — only when your car starts"
      }
    ]
  },

  "inverter-battery-guide": {
    slug: "inverter-battery-guide",
    title: "Choosing the right inverter battery for your home",
    excerpt: "Power cuts don't have to mean discomfort. Here's how to pick the right inverter battery capacity for your Bengaluru home.",
    category: "HOME POWER",
    readTime: "7 min read",
    date: "August 10, 2026",
    image: "/images/blog-inverter.jpg",
    sections: [
      {
        heading: "Why inverter battery choice matters",
        body: "Bengaluru's power infrastructure has improved, but scheduled maintenance cuts, monsoon outages and area-specific load shedding still happen. The right inverter battery setup means your family barely notices when the power goes out.\n\nChoose too small and your backup lasts 30 minutes. Choose too large and you've wasted money. This guide helps you find the sweet spot."
      },
      {
        heading: "Step 1: Calculate your power load",
        body: "List every appliance you want to run during a power cut and note its wattage:\n\n| Appliance | Typical Wattage |\n|---|---|\n| LED Tube Light | 20W |\n| Ceiling Fan | 75W |\n| Wi-Fi Router | 15W |\n| TV (LED 43\") | 80W |\n| Laptop Charger | 65W |\n| Refrigerator | 150W |\n| Phone Charger | 10W |\n\n**Example:** 3 fans (225W) + 4 lights (80W) + 1 TV (80W) + 1 router (15W) = **400W total load**\n\nThis is your starting point for choosing battery capacity."
      },
      {
        heading: "Step 2: Decide your backup duration",
        body: "How long do you need backup power? This depends on your area:\n\n- **Minimal cuts (30 min–1 hr):** Whitefield, Electronic City, Sarjapur — a 100Ah battery is usually enough\n- **Moderate cuts (1–2 hrs):** Marathahalli, Bannerghatta, Yelahanka — go for 150Ah\n- **Frequent cuts (2–4 hrs):** Outskirts, new layouts, areas near construction — consider 180Ah–200Ah\n\n**The formula:** Backup hours = (Battery Ah × Battery Voltage × 0.7) ÷ Total Load\n\nFor a 150Ah/12V battery with 400W load: (150 × 12 × 0.7) ÷ 400 = **3.15 hours**"
      },
      {
        heading: "Step 3: Choose between flat plate and tubular",
        body: "**Flat Plate batteries:**\n- Lower price (₹4,000–₹8,000)\n- Good for areas with infrequent power cuts\n- Shorter lifespan (2–3 years)\n- Faster charging time\n\n**Tubular batteries:**\n- Higher price (₹8,000–₹18,000)\n- Built for frequent and long power cuts\n- Longer lifespan (4–5 years)\n- Better deep-discharge recovery\n- Less water topping needed\n\n**Our recommendation:** For most Bengaluru homes, a **tall tubular battery** offers the best value over its lifetime. The higher upfront cost is offset by 40–60% longer life."
      },
      {
        heading: "Step 4: Match the battery to your inverter",
        body: "Your inverter's VA rating must handle your total load:\n\n- **400W load:** Need at least 600VA inverter (accounting for power factor)\n- **800W load:** Need at least 1100VA inverter\n- **1200W load:** Need at least 1600VA inverter\n\n**Important:** The inverter voltage (12V or 24V) must match your battery configuration. A 24V inverter needs two 12V batteries connected in series.\n\nIf you're unsure about compatibility, our technicians verify this during every installation — no guesswork involved."
      },
      {
        heading: "Top inverter battery brands we carry",
        body: "All batteries on BatteryBooking are 100% genuine with manufacturer-backed warranty:\n\n- **Luminous** — India's most trusted inverter battery brand. Red Charge and ILTT series for homes.\n- **Amaron** — Current series with low-maintenance design and consistent performance.\n- **Exide** — Instabrite and New Insta Brite series. Wide network for warranty claims.\n- **Livguard** — Competitive pricing with solid tubular options for budget-conscious buyers.\n\nAll come with **free doorstep delivery, installation and old battery exchange** in Bengaluru."
      },
      {
        heading: "Maintenance tips to extend battery life",
        body: "A well-maintained inverter battery can last 4–5 years:\n\n1. **Check water levels monthly** — Top up with distilled water only. Never use tap water.\n2. **Keep terminals clean** — Apply petroleum jelly to prevent corrosion.\n3. **Don't let it fully discharge** — Deep discharge damages plates. Shut off heavy loads when backup is low.\n4. **Ensure ventilation** — Batteries release hydrogen during charging. Keep the area ventilated.\n5. **Use it regularly** — If you have very few power cuts, manually discharge and recharge once a month.\n\nNeed help choosing? Use our Battery Finder or call our power desk at **+91 91130 87422**."
      }
    ]
  },

  "battery-exchange-guide": {
    slug: "battery-exchange-guide",
    title: "How old-battery exchange works",
    excerpt: "Your old battery still has value. Learn how BatteryBooking's exchange program gives you fair value while recycling responsibly.",
    category: "BUYING GUIDE",
    readTime: "6 min read",
    date: "August 5, 2026",
    image: "/images/blog-exchange.jpg",
    sections: [
      {
        heading: "Why battery exchange matters",
        body: "Every year, millions of lead-acid batteries reach end-of-life in India. Lead is toxic and can contaminate soil and groundwater if disposed improperly. But here's the good part: **lead-acid batteries are 98% recyclable** — making them one of the most successfully recycled products in the world.\n\nWhen you exchange your old battery with BatteryBooking, you get fair value for it AND ensure it's recycled through authorized channels. It's good for your wallet and the environment."
      },
      {
        heading: "How much is your old battery worth?",
        body: "Exchange value depends on the battery's type, capacity and condition:\n\n| Battery Type | Capacity | Typical Exchange Value |\n|---|---|---|\n| Car battery | 35Ah–65Ah | ₹500–₹1,200 |\n| Car battery (large) | 65Ah–100Ah | ₹1,000–₹2,000 |\n| Inverter battery | 100Ah–150Ah | ₹1,200–₹2,500 |\n| Inverter battery (tall) | 150Ah–220Ah | ₹2,000–₹3,500 |\n| Two-wheeler battery | 5Ah–14Ah | ₹100–₹300 |\n\n**Note:** These are indicative ranges. The exact value is assessed by our technician during the doorstep visit based on the battery's weight and condition. The exchange amount is deducted from your new battery's price."
      },
      {
        heading: "The exchange process: 4 simple steps",
        body: "**Step 1: Order your new battery**\nUse our Battery Finder or browse the catalogue. Select the \"I have a battery to exchange\" option during checkout.\n\n**Step 2: Technician visits**\nOur trained technician arrives at your doorstep with the new battery. They inspect and weigh your old battery on-site.\n\n**Step 3: Instant exchange value**\nYou see the exchange value before committing. The amount is deducted from your new battery price instantly.\n\n**Step 4: Responsible recycling**\nWe transport the old battery to authorized recycling facilities. You receive a digital exchange receipt for your records."
      },
      {
        heading: "What batteries do we accept?",
        body: "We accept most lead-acid batteries regardless of brand:\n\n✅ **We accept:**\n- Car and SUV batteries (any brand, any age)\n- Inverter batteries (flat plate and tubular)\n- Two-wheeler batteries\n- Solar batteries\n- UPS batteries\n\n❌ **We don't accept:**\n- Lithium-ion batteries (laptop, phone batteries)\n- Completely broken/cracked cases with acid leakage\n- Non-lead-acid chemistries (NiMH, NiCd)\n\n**Even dead batteries have value!** The lead inside is what's recycled, so a completely dead battery is still worth exchanging."
      },
      {
        heading: "Where does your old battery go?",
        body: "BatteryBooking partners with **CPCB-authorized recyclers** to ensure every battery is handled safely:\n\n1. **Collection:** Our technicians collect old batteries during installation visits\n2. **Sorting:** Batteries are sorted by chemistry and type at our Bengaluru hub\n3. **Transport:** Authorized transporters move them to recycling facilities\n4. **Recycling:** Lead is smelted and purified, plastic is recycled, acid is neutralized\n5. **Reuse:** Recycled lead goes back into manufacturing new batteries\n\nThis closed-loop process means your old battery literally becomes someone's new battery. The recycling rate for lead-acid batteries in organized channels exceeds **98%**."
      },
      {
        heading: "Tips to get the best exchange value",
        body: "1. **Don't drain it completely** — A battery with some remaining charge weighs more (electrolyte intact) and gets a better price.\n2. **Keep terminals clean** — Heavily corroded batteries may be assessed lower.\n3. **Exchange at purchase** — The best exchange rates are available when you buy a new battery. Standalone buyback rates are typically 10–15% lower.\n4. **Don't remove acid** — Some people drain the acid before disposal, which reduces weight and exchange value.\n5. **Have the old battery ready** — Our technician's visit is time-bound, so keep the old battery accessible.\n\nReady to exchange? Browse our catalogue and select the exchange option at checkout, or call **+91 91130 87422** for a quick estimate."
      }
    ]
  }
};

/** Get all posts as an array, sorted by date (newest first) */
export function getAllPosts(): BlogPostData[] {
  return Object.values(BLOG_POSTS).sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}
