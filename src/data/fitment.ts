/**
 * Fitment shapes and the finder's copy deck.
 *
 * No vehicle or battery data lives here — makes, models and batteries all come
 * from Supabase. What remains is the wording and routing the UI needs
 * regardless of what is in the database. The sample catalogue used to build
 * seed.sql is in supabase/seed-data/catalogue.json.
 */

export type FitModel = { name: string; fuel: string; years: string; group: string[] };
export type FitMake = { name: string; models: FitModel[] };
export type FitBattery = {
  name: string; brand: string; group: string;
  /** URL slug for linking to the product detail page. */
  slug: string;
  /** Formatted capacity string, e.g. "150 Ah" — empty for products without a Capacity spec. */
  capacity: string;
  price: number; mrp: number; warranty: string; tone: string; tag?: string;
  /** Primary uploaded photo. Null falls back to the illustrated battery. */
  image: string | null;
  imageAlt: string;
  variantId: string;
};

/** Collection slug -> finder category, used to lock the finder on a listing page. */
export const collectionCategories: Record<string, string> = {
  "car-batteries": "Car",
  "inverter-batteries": "Inverter",
  "two-wheeler-batteries": "Two-wheeler",
  "solar-batteries": "Solar",
  "generator-batteries": "Generator",
};

export type FinderCategory = {
  symbol: string;
  makeStep: string;
  modelStep: string;
  makeHeading: string;
  makeHint: string;
  modelHint: string;
  searchNoun: string;
  /** Filled in from the vehicles table at request time. */
  makes: FitMake[];
  /**
   * True for categories that don't use vehicle fitment (inverter, solar,
   * generator). The finder skips the vehicle brand/model steps and instead
   * shows a product brand picker → inline product list.
   */
  noFitment?: boolean;
  /** Collection slug used to link to the full listing page. */
  collectionSlug?: string;
  /**
   * Products pre-loaded for no-fitment categories (inverter, solar, generator).
   * Populated by getFinderData() at request time — empty array here.
   */
  noFitmentBatteries?: FitBattery[];
};


/**
 * Wording for each finder category. `makes` is always empty here and is
 * populated by getFinderData() from the database.
 */
export const finderCategories: Record<string, FinderCategory> = {
  Car: {
    symbol: "▱",
    makeStep: "Car brand",
    modelStep: "Car model",
    makeHeading: "Pick your car brand",
    makeHint: "Choose the manufacturer of your car.",
    modelHint: "Pick the exact variant so we match the right case size and terminal layout.",
    searchNoun: "car brands",
    makes: [],
  },
  "Two-wheeler": {
    symbol: "◉",
    makeStep: "Bike brand",
    modelStep: "Bike model",
    makeHeading: "Pick your bike brand",
    makeHint: "Choose the manufacturer of your two-wheeler.",
    modelHint: "Pick your exact ride so we match the right Ah rating.",
    searchNoun: "bike brands",
    makes: [],
  },
  Inverter: {
    symbol: "⌂",
    makeStep: "Inverter brand",
    modelStep: "Capacity",
    makeHeading: "Pick your inverter brand",
    makeHint: "Choose the brand of the inverter already at home.",
    modelHint: "Pick the VA rating printed on your inverter.",
    searchNoun: "inverter brands",
    makes: [],
    noFitment: true,
    collectionSlug: "inverter-batteries",
  },
  Solar: {
    symbol: "☼",
    makeStep: "System brand",
    modelStep: "System size",
    makeHeading: "Pick your solar brand",
    makeHint: "Choose the brand of your solar system.",
    modelHint: "Pick the system size you have installed or planned.",
    searchNoun: "solar brands",
    makes: [],
    noFitment: true,
    collectionSlug: "solar-batteries",
  },
  Generator: {
    symbol: "⚡",
    makeStep: "Generator brand",
    modelStep: "Generator model",
    makeHeading: "Pick your generator brand",
    makeHint: "Choose the brand of your generator.",
    modelHint: "Pick the exact model.",
    searchNoun: "generator brands",
    makes: [],
    noFitment: true,
    collectionSlug: "generator-batteries",
  },
};

