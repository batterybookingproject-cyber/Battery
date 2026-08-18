export type Product = {
  slug: string;
  name: string;
  category: string;
  /** Headline price, which assumes the old battery is handed back. */
  price: string;
  oldPrice: string;
  discount: string;
  /** Price when no old battery is returned: headline + core charge. */
  priceWithoutExchange: string;
  coreCharge: number;
  spec: string;
  feature: string;
  warranty: string;
  tone: string;
  tag?: string;
  stock: number;
  /** "In stock" | "Low stock" | "Sold out" */
  stockLabel: string;
};

export const products: Product[] = [
  { slug: "amaron-hi-life-55b24r", name: "Amaron Hi Life 55B24R", category: "Car battery", price: "₹5,499", oldPrice: "₹6,300", discount: "13% off", priceWithoutExchange: "₹6,299", coreCharge: 800, spec: "45 Ah", feature: "55 months warranty", warranty: "55 months", tone: "olive", tag: "Best seller", stock: 25, stockLabel: "In stock" },
  { slug: "exide-inva-tubular-it500", name: "Exide Inva Tubular IT500", category: "Inverter battery", price: "₹15,800", oldPrice: "₹18,230", discount: "13% off", priceWithoutExchange: "₹17,800", coreCharge: 2000, spec: "150 Ah", feature: "66 months warranty", warranty: "66 months", tone: "blue", tag: "Top rated", stock: 12, stockLabel: "In stock" },
  { slug: "sf-sonic-moto-vrla", name: "SF Sonic Moto VRLA", category: "Two-wheeler battery", price: "₹1,249", oldPrice: "₹1,480", discount: "16% off", priceWithoutExchange: "₹1,399", coreCharge: 150, spec: "5 Ah", feature: "48 months warranty", warranty: "48 months", tone: "orange", stock: 40, stockLabel: "In stock" },
  { slug: "luminous-rc-18000", name: "Luminous RC 18000", category: "Inverter battery", price: "₹17,900", oldPrice: "₹21,000", discount: "15% off", priceWithoutExchange: "₹19,900", coreCharge: 2000, spec: "150 Ah", feature: "60 months warranty", warranty: "60 months", tone: "violet", tag: "New", stock: 4, stockLabel: "Low stock" },
  { slug: "bosch-s4-60ah", name: "Bosch S4 60Ah", category: "Car battery", price: "₹6,499", oldPrice: "₹7,250", discount: "10% off", priceWithoutExchange: "₹7,699", coreCharge: 1200, spec: "60 Ah", feature: "540 CCA", warranty: "48 months", tone: "teal", stock: 18, stockLabel: "In stock" },
  { slug: "livguard-solar-100ah", name: "Livguard Solar 100Ah", category: "Solar battery", price: "₹12,600", oldPrice: "₹14,100", discount: "11% off", priceWithoutExchange: "₹12,600", coreCharge: 0, spec: "100 Ah", feature: "Tubular technology", warranty: "60 months", tone: "yellow", stock: 9, stockLabel: "In stock" },
];
