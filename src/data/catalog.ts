export type Product = {
  name: string;
  category: string;
  price: string;
  oldPrice: string;
  discount: string;
  spec: string;
  feature: string;
  warranty: string;
  tone: string;
  tag?: string;
};

export const products: Product[] = [
  { name: "Amaron Hi Life 55B24R", category: "Car battery", price: "₹5,499", oldPrice: "₹6,300", discount: "13% off", spec: "45 Ah", feature: "55 months warranty", warranty: "55 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Inva Tubular IT500", category: "Inverter battery", price: "₹15,800", oldPrice: "₹18,230", discount: "13% off", spec: "150 Ah", feature: "66 months warranty", warranty: "66 months", tone: "blue", tag: "Top rated" },
  { name: "SF Sonic Moto VRLA", category: "Two-wheeler battery", price: "₹1,249", oldPrice: "₹1,480", discount: "16% off", spec: "5 Ah", feature: "48 months warranty", warranty: "48 months", tone: "orange" },
  { name: "Luminous RC 18000", category: "Inverter battery", price: "₹17,900", oldPrice: "₹21,000", discount: "15% off", spec: "150 Ah", feature: "60 months warranty", warranty: "60 months", tone: "violet", tag: "New" },
  { name: "Bosch S4 60Ah", category: "Car battery", price: "₹6,499", oldPrice: "₹7,250", discount: "10% off", spec: "60 Ah", feature: "540 CCA", warranty: "48 months", tone: "teal" },
  { name: "Livguard Solar 100Ah", category: "Solar battery", price: "₹12,600", oldPrice: "₹14,100", discount: "11% off", spec: "100 Ah", feature: "Tubular technology", warranty: "60 months", tone: "yellow" },
];
