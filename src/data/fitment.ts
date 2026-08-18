export type FitModel = { name: string; fuel: string; years: string; group: string };

export type FitMake = { name: string; models: FitModel[] };

export type FitBattery = { name: string; brand: string; group: string; price: number; mrp: number; warranty: string; tone: string; tag?: string };

export const carMakes: FitMake[] = [
  { name: "Maruti Suzuki", models: [
    { name: "Alto K10", fuel: "Petrol", years: "2022–2026", group: "B20" },
    { name: "WagonR", fuel: "Petrol", years: "2019–2026", group: "B20" },
    { name: "Swift", fuel: "Petrol", years: "2018–2026", group: "B20" },
    { name: "Celerio", fuel: "Petrol", years: "2021–2026", group: "B20" },
    { name: "Baleno", fuel: "Petrol", years: "2015–2026", group: "B24" },
    { name: "Dzire", fuel: "Petrol", years: "2017–2026", group: "B24" },
    { name: "Ertiga", fuel: "Petrol", years: "2018–2026", group: "B24" },
    { name: "Brezza", fuel: "Petrol", years: "2022–2026", group: "DIN44" },
    { name: "Ciaz", fuel: "Petrol", years: "2018–2026", group: "DIN44" },
    { name: "Grand Vitara", fuel: "Petrol", years: "2022–2026", group: "DIN50" },
  ] },
  { name: "Hyundai", models: [
    { name: "Grand i10 Nios", fuel: "Petrol", years: "2019–2026", group: "B20" },
    { name: "Aura", fuel: "Petrol", years: "2020–2026", group: "B24" },
    { name: "Exter", fuel: "Petrol", years: "2023–2026", group: "B24" },
    { name: "i20", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Venue", fuel: "Petrol", years: "2019–2026", group: "DIN44" },
    { name: "Venue", fuel: "Diesel", years: "2019–2026", group: "DIN60" },
    { name: "Verna", fuel: "Petrol", years: "2023–2026", group: "DIN50" },
    { name: "Creta", fuel: "Petrol", years: "2020–2026", group: "DIN50" },
    { name: "Creta", fuel: "Diesel", years: "2020–2026", group: "DIN60" },
    { name: "Alcazar", fuel: "Diesel", years: "2021–2026", group: "DIN65" },
  ] },
  { name: "Tata Motors", models: [
    { name: "Tiago", fuel: "Petrol", years: "2020–2026", group: "B20" },
    { name: "Tigor", fuel: "Petrol", years: "2020–2026", group: "B24" },
    { name: "Altroz", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Punch", fuel: "Petrol", years: "2021–2026", group: "DIN44" },
    { name: "Nexon", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Nexon", fuel: "Diesel", years: "2020–2026", group: "DIN60" },
    { name: "Curvv", fuel: "Petrol", years: "2024–2026", group: "DIN50" },
    { name: "Harrier", fuel: "Diesel", years: "2019–2026", group: "DIN65" },
    { name: "Safari", fuel: "Diesel", years: "2021–2026", group: "DIN65" },
  ] },
  { name: "Mahindra", models: [
    { name: "XUV300", fuel: "Petrol", years: "2019–2026", group: "DIN50" },
    { name: "XUV 3XO", fuel: "Petrol", years: "2024–2026", group: "DIN50" },
    { name: "Bolero", fuel: "Diesel", years: "2020–2026", group: "DIN60" },
    { name: "Thar", fuel: "Diesel", years: "2020–2026", group: "DIN65" },
    { name: "Scorpio N", fuel: "Diesel", years: "2022–2026", group: "DIN74" },
    { name: "XUV700", fuel: "Diesel", years: "2021–2026", group: "DIN74" },
  ] },
  { name: "Honda", models: [
    { name: "Amaze", fuel: "Petrol", years: "2018–2026", group: "B24" },
    { name: "Jazz", fuel: "Petrol", years: "2020–2026", group: "B24" },
    { name: "City", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Elevate", fuel: "Petrol", years: "2023–2026", group: "DIN50" },
  ] },
  { name: "Toyota", models: [
    { name: "Glanza", fuel: "Petrol", years: "2019–2026", group: "B24" },
    { name: "Rumion", fuel: "Petrol", years: "2023–2026", group: "B24" },
    { name: "Urban Cruiser Hyryder", fuel: "Petrol", years: "2022–2026", group: "DIN50" },
    { name: "Innova Crysta", fuel: "Diesel", years: "2016–2026", group: "DIN74" },
    { name: "Fortuner", fuel: "Diesel", years: "2016–2026", group: "DIN74" },
  ] },
  { name: "Kia", models: [
    { name: "Sonet", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Sonet", fuel: "Diesel", years: "2020–2026", group: "DIN60" },
    { name: "Seltos", fuel: "Petrol", years: "2019–2026", group: "DIN50" },
    { name: "Carens", fuel: "Diesel", years: "2022–2026", group: "DIN60" },
    { name: "Carnival", fuel: "Diesel", years: "2020–2026", group: "DIN74" },
  ] },
  { name: "MG", models: [
    { name: "Astor", fuel: "Petrol", years: "2021–2026", group: "DIN50" },
    { name: "Hector", fuel: "Petrol", years: "2019–2026", group: "DIN60" },
    { name: "Hector", fuel: "Diesel", years: "2019–2026", group: "DIN65" },
    { name: "Gloster", fuel: "Diesel", years: "2020–2026", group: "DIN74" },
  ] },
  { name: "Volkswagen", models: [
    { name: "Polo", fuel: "Petrol", years: "2015–2022", group: "DIN44" },
    { name: "Virtus", fuel: "Petrol", years: "2022–2026", group: "DIN50" },
    { name: "Taigun", fuel: "Petrol", years: "2021–2026", group: "DIN50" },
  ] },
  { name: "Skoda", models: [
    { name: "Rapid", fuel: "Petrol", years: "2016–2022", group: "DIN44" },
    { name: "Slavia", fuel: "Petrol", years: "2022–2026", group: "DIN50" },
    { name: "Kushaq", fuel: "Petrol", years: "2021–2026", group: "DIN50" },
  ] },
  { name: "Renault", models: [
    { name: "Kwid", fuel: "Petrol", years: "2015–2026", group: "B20" },
    { name: "Triber", fuel: "Petrol", years: "2019–2026", group: "B24" },
    { name: "Kiger", fuel: "Petrol", years: "2021–2026", group: "DIN44" },
  ] },
  { name: "Nissan", models: [
    { name: "Magnite", fuel: "Petrol", years: "2020–2026", group: "DIN44" },
    { name: "Kicks", fuel: "Petrol", years: "2019–2024", group: "DIN50" },
  ] },
  { name: "Ford", models: [
    { name: "Figo", fuel: "Petrol", years: "2015–2022", group: "DIN44" },
    { name: "EcoSport", fuel: "Petrol", years: "2017–2022", group: "DIN50" },
    { name: "EcoSport", fuel: "Diesel", years: "2017–2022", group: "DIN60" },
    { name: "Endeavour", fuel: "Diesel", years: "2016–2022", group: "DIN74" },
  ] },
  { name: "Chevrolet", models: [
    { name: "Beat", fuel: "Petrol", years: "2011–2017", group: "B20" },
    { name: "Beat", fuel: "Diesel", years: "2011–2017", group: "DIN44" },
    { name: "Cruze", fuel: "Diesel", years: "2012–2017", group: "DIN60" },
  ] },
];

export const bikeMakes: FitMake[] = [
  { name: "Hero", models: [
    { name: "Splendor Plus", fuel: "Petrol", years: "2018–2026", group: "TW3" },
    { name: "HF Deluxe", fuel: "Petrol", years: "2018–2026", group: "TW3" },
    { name: "Passion Pro", fuel: "Petrol", years: "2019–2026", group: "TW3" },
    { name: "Xtreme 160R", fuel: "Petrol", years: "2020–2026", group: "TW5" },
    { name: "Xpulse 200", fuel: "Petrol", years: "2019–2026", group: "TW5" },
  ] },
  { name: "Honda", models: [
    { name: "Activa 6G", fuel: "Petrol", years: "2020–2026", group: "TW3" },
    { name: "Shine 125", fuel: "Petrol", years: "2019–2026", group: "TW3" },
    { name: "Unicorn", fuel: "Petrol", years: "2020–2026", group: "TW5" },
    { name: "Hornet 2.0", fuel: "Petrol", years: "2020–2026", group: "TW5" },
    { name: "CB350", fuel: "Petrol", years: "2021–2026", group: "TW9" },
  ] },
  { name: "Bajaj", models: [
    { name: "Platina 110", fuel: "Petrol", years: "2019–2026", group: "TW3" },
    { name: "Pulsar 125", fuel: "Petrol", years: "2019–2026", group: "TW5" },
    { name: "Pulsar NS200", fuel: "Petrol", years: "2017–2026", group: "TW9" },
    { name: "Dominar 400", fuel: "Petrol", years: "2019–2026", group: "TW9" },
  ] },
  { name: "TVS", models: [
    { name: "Jupiter 110", fuel: "Petrol", years: "2019–2026", group: "TW3" },
    { name: "Raider 125", fuel: "Petrol", years: "2021–2026", group: "TW5" },
    { name: "Ntorq 125", fuel: "Petrol", years: "2018–2026", group: "TW5" },
    { name: "Apache RTR 160", fuel: "Petrol", years: "2018–2026", group: "TW5" },
    { name: "Apache RR 310", fuel: "Petrol", years: "2019–2026", group: "TW9" },
  ] },
  { name: "Royal Enfield", models: [
    { name: "Hunter 350", fuel: "Petrol", years: "2022–2026", group: "TW9" },
    { name: "Classic 350", fuel: "Petrol", years: "2021–2026", group: "TW9" },
    { name: "Bullet 350", fuel: "Petrol", years: "2023–2026", group: "TW9" },
    { name: "Himalayan 450", fuel: "Petrol", years: "2024–2026", group: "TW12" },
    { name: "Interceptor 650", fuel: "Petrol", years: "2019–2026", group: "TW12" },
  ] },
  { name: "Yamaha", models: [
    { name: "Fascino 125", fuel: "Petrol", years: "2020–2026", group: "TW5" },
    { name: "FZ-S FI", fuel: "Petrol", years: "2019–2026", group: "TW5" },
    { name: "MT-15", fuel: "Petrol", years: "2019–2026", group: "TW5" },
    { name: "R15 V4", fuel: "Petrol", years: "2021–2026", group: "TW5" },
  ] },
  { name: "Suzuki", models: [
    { name: "Access 125", fuel: "Petrol", years: "2019–2026", group: "TW5" },
    { name: "Burgman Street", fuel: "Petrol", years: "2018–2026", group: "TW5" },
    { name: "Gixxer 250", fuel: "Petrol", years: "2019–2026", group: "TW9" },
  ] },
  { name: "KTM", models: [
    { name: "Duke 200", fuel: "Petrol", years: "2017–2026", group: "TW9" },
    { name: "Duke 390", fuel: "Petrol", years: "2017–2026", group: "TW12" },
    { name: "RC 390", fuel: "Petrol", years: "2017–2026", group: "TW12" },
  ] },
];

export const inverterMakes: FitMake[] = [
  { name: "Luminous", models: [
    { name: "700 VA", fuel: "1 battery", years: "Up to 3 hours", group: "INV100" },
    { name: "900 VA", fuel: "1 battery", years: "Up to 4 hours", group: "INV150" },
    { name: "1500 VA", fuel: "2 batteries", years: "Up to 5 hours", group: "INV200" },
  ] },
  { name: "Exide", models: [
    { name: "850 VA", fuel: "1 battery", years: "Up to 3 hours", group: "INV100" },
    { name: "1100 VA", fuel: "1 battery", years: "Up to 4 hours", group: "INV150" },
    { name: "1650 VA", fuel: "2 batteries", years: "Up to 5 hours", group: "INV200" },
  ] },
  { name: "Microtek", models: [
    { name: "800 VA", fuel: "1 battery", years: "Up to 3 hours", group: "INV100" },
    { name: "1000 VA", fuel: "1 battery", years: "Up to 4 hours", group: "INV150" },
    { name: "2000 VA", fuel: "2 batteries", years: "Up to 6 hours", group: "INV200" },
  ] },
  { name: "V-Guard", models: [
    { name: "900 VA", fuel: "1 battery", years: "Up to 4 hours", group: "INV150" },
    { name: "1500 VA", fuel: "2 batteries", years: "Up to 5 hours", group: "INV200" },
  ] },
  { name: "Livguard", models: [
    { name: "750 VA", fuel: "1 battery", years: "Up to 3 hours", group: "INV100" },
    { name: "1100 VA", fuel: "1 battery", years: "Up to 4 hours", group: "INV150" },
    { name: "1750 VA", fuel: "2 batteries", years: "Up to 6 hours", group: "INV200" },
  ] },
];

export const solarMakes: FitMake[] = [
  { name: "Luminous", models: [
    { name: "1 kW off-grid", fuel: "2 batteries", years: "Daily 4–5 units", group: "SOL100" },
    { name: "2 kW off-grid", fuel: "4 batteries", years: "Daily 8–9 units", group: "SOL150" },
    { name: "3 kW hybrid", fuel: "4 batteries", years: "Daily 12–13 units", group: "SOL200" },
  ] },
  { name: "Livguard", models: [
    { name: "1 kW off-grid", fuel: "2 batteries", years: "Daily 4–5 units", group: "SOL100" },
    { name: "2 kW off-grid", fuel: "4 batteries", years: "Daily 8–9 units", group: "SOL150" },
    { name: "5 kW hybrid", fuel: "8 batteries", years: "Daily 20–22 units", group: "SOL200" },
  ] },
  { name: "Exide", models: [
    { name: "1 kW off-grid", fuel: "2 batteries", years: "Daily 4–5 units", group: "SOL100" },
    { name: "3 kW hybrid", fuel: "4 batteries", years: "Daily 12–13 units", group: "SOL200" },
  ] },
  { name: "UTL", models: [
    { name: "2 kW off-grid", fuel: "4 batteries", years: "Daily 8–9 units", group: "SOL150" },
    { name: "5 kW hybrid", fuel: "8 batteries", years: "Daily 20–22 units", group: "SOL200" },
  ] },
];

export const fitBatteries: FitBattery[] = [
  { name: "Amaron Flo 35Ah", brand: "Amaron", group: "B20", price: 4299, mrp: 4950, warranty: "60 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Eezy EY700-L", brand: "Exide", group: "B20", price: 3999, mrp: 4600, warranty: "55 months", tone: "blue" },
  { name: "Livguard IT 38B20L", brand: "Livguard", group: "B20", price: 3849, mrp: 4450, warranty: "54 months", tone: "orange" },
  { name: "SF Sonic Flash Start FS1440", brand: "SF Sonic", group: "B20", price: 3749, mrp: 4300, warranty: "48 months", tone: "teal" },
  { name: "Amaron Hi Life 55B24R", brand: "Amaron", group: "B24", price: 5499, mrp: 6300, warranty: "55 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Mileage ML55B24LS", brand: "Exide", group: "B24", price: 5199, mrp: 5990, warranty: "55 months", tone: "blue" },
  { name: "Livguard IT 55B24LS", brand: "Livguard", group: "B24", price: 4999, mrp: 5750, warranty: "54 months", tone: "orange" },
  { name: "Bosch S4 45Ah", brand: "Bosch", group: "B24", price: 5749, mrp: 6500, warranty: "48 months", tone: "violet", tag: "Top rated" },
  { name: "Amaron Pro DIN44", brand: "Amaron", group: "DIN44", price: 6199, mrp: 7100, warranty: "60 months", tone: "olive", tag: "Top rated" },
  { name: "Exide Matrix DIN44", brand: "Exide", group: "DIN44", price: 5899, mrp: 6750, warranty: "55 months", tone: "blue" },
  { name: "Livguard DIN44", brand: "Livguard", group: "DIN44", price: 5649, mrp: 6450, warranty: "54 months", tone: "orange" },
  { name: "Bosch S5 DIN44", brand: "Bosch", group: "DIN44", price: 6449, mrp: 7300, warranty: "48 months", tone: "violet" },
  { name: "Amaron Pro DIN50", brand: "Amaron", group: "DIN50", price: 6999, mrp: 7990, warranty: "60 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Matrix DIN50", brand: "Exide", group: "DIN50", price: 6599, mrp: 7550, warranty: "55 months", tone: "blue" },
  { name: "Livguard DIN50", brand: "Livguard", group: "DIN50", price: 6349, mrp: 7250, warranty: "54 months", tone: "orange" },
  { name: "Bosch S5 DIN50", brand: "Bosch", group: "DIN50", price: 7249, mrp: 8200, warranty: "48 months", tone: "teal" },
  { name: "Amaron Pro DIN60", brand: "Amaron", group: "DIN60", price: 8299, mrp: 9450, warranty: "60 months", tone: "olive", tag: "Top rated" },
  { name: "Exide Matrix DIN60", brand: "Exide", group: "DIN60", price: 7849, mrp: 8950, warranty: "55 months", tone: "blue" },
  { name: "Livguard DIN60", brand: "Livguard", group: "DIN60", price: 7599, mrp: 8650, warranty: "54 months", tone: "orange" },
  { name: "Tata Green DIN60", brand: "Tata Green", group: "DIN60", price: 7349, mrp: 8400, warranty: "48 months", tone: "yellow" },
  { name: "Amaron Pro DIN65", brand: "Amaron", group: "DIN65", price: 9199, mrp: 10450, warranty: "60 months", tone: "olive" },
  { name: "Exide Matrix DIN65", brand: "Exide", group: "DIN65", price: 8699, mrp: 9900, warranty: "55 months", tone: "blue", tag: "Best seller" },
  { name: "Livguard DIN65", brand: "Livguard", group: "DIN65", price: 8449, mrp: 9600, warranty: "54 months", tone: "orange" },
  { name: "Bosch S5 DIN65", brand: "Bosch", group: "DIN65", price: 9549, mrp: 10800, warranty: "48 months", tone: "violet" },
  { name: "Amaron Pro DIN74", brand: "Amaron", group: "DIN74", price: 10499, mrp: 11900, warranty: "60 months", tone: "olive", tag: "Top rated" },
  { name: "Exide Matrix DIN74", brand: "Exide", group: "DIN74", price: 9999, mrp: 11350, warranty: "55 months", tone: "blue" },
  { name: "Livguard DIN74", brand: "Livguard", group: "DIN74", price: 9749, mrp: 11050, warranty: "54 months", tone: "orange" },
  { name: "Bosch S5 DIN74", brand: "Bosch", group: "DIN74", price: 10849, mrp: 12300, warranty: "48 months", tone: "teal" },
  { name: "Amaron Pro Bike Rider 3Ah", brand: "Amaron", group: "TW3", price: 1049, mrp: 1250, warranty: "48 months", tone: "orange", tag: "Best seller" },
  { name: "Exide Xplore XLTZ4", brand: "Exide", group: "TW3", price: 949, mrp: 1150, warranty: "42 months", tone: "blue" },
  { name: "Livguard LGBTZ4", brand: "Livguard", group: "TW3", price: 899, mrp: 1090, warranty: "42 months", tone: "teal" },
  { name: "Amaron Pro Bike Rider 5Ah", brand: "Amaron", group: "TW5", price: 1349, mrp: 1590, warranty: "48 months", tone: "orange" },
  { name: "SF Sonic Moto VRLA FTZ5L", brand: "SF Sonic", group: "TW5", price: 1249, mrp: 1480, warranty: "48 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Xplore XLTZ5", brand: "Exide", group: "TW5", price: 1199, mrp: 1420, warranty: "42 months", tone: "blue" },
  { name: "Amaron Pro Bike Rider 9Ah", brand: "Amaron", group: "TW9", price: 2099, mrp: 2450, warranty: "48 months", tone: "orange", tag: "Top rated" },
  { name: "Exide Xplore XLTZ9", brand: "Exide", group: "TW9", price: 1949, mrp: 2290, warranty: "42 months", tone: "blue" },
  { name: "Livguard LGBTZ9", brand: "Livguard", group: "TW9", price: 1899, mrp: 2220, warranty: "42 months", tone: "teal" },
  { name: "Amaron Pro Bike Rider 12Ah", brand: "Amaron", group: "TW12", price: 2749, mrp: 3190, warranty: "48 months", tone: "orange" },
  { name: "Exide Xplore XL12A", brand: "Exide", group: "TW12", price: 2549, mrp: 2980, warranty: "42 months", tone: "blue" },
  { name: "Livguard LGBT12", brand: "Livguard", group: "TW12", price: 2499, mrp: 2900, warranty: "42 months", tone: "violet" },
  { name: "Amaron Tall Tubular 100Ah", brand: "Amaron", group: "INV100", price: 9899, mrp: 11200, warranty: "48 months", tone: "olive" },
  { name: "Exide Inva Tubular IT400", brand: "Exide", group: "INV100", price: 10499, mrp: 11900, warranty: "48 months", tone: "blue", tag: "Best seller" },
  { name: "Luminous ILTT 18048", brand: "Luminous", group: "INV100", price: 10199, mrp: 11500, warranty: "48 months", tone: "violet" },
  { name: "Exide Inva Tubular IT500", brand: "Exide", group: "INV150", price: 15800, mrp: 18230, warranty: "66 months", tone: "blue", tag: "Top rated" },
  { name: "Luminous Red Charge RC 18000", brand: "Luminous", group: "INV150", price: 17900, mrp: 21000, warranty: "60 months", tone: "violet" },
  { name: "Amaron Tall Tubular 150Ah", brand: "Amaron", group: "INV150", price: 15299, mrp: 17600, warranty: "60 months", tone: "olive" },
  { name: "Livguard IT 1548TT", brand: "Livguard", group: "INV150", price: 14899, mrp: 17100, warranty: "54 months", tone: "orange" },
  { name: "Exide Inva Tubular IT700", brand: "Exide", group: "INV200", price: 20499, mrp: 23400, warranty: "66 months", tone: "blue" },
  { name: "Luminous Red Charge RC 25000", brand: "Luminous", group: "INV200", price: 21900, mrp: 25000, warranty: "60 months", tone: "violet", tag: "Best seller" },
  { name: "Amaron Tall Tubular 200Ah", brand: "Amaron", group: "INV200", price: 19999, mrp: 22800, warranty: "60 months", tone: "olive" },
  { name: "Livguard Solar 100Ah", brand: "Livguard", group: "SOL100", price: 12600, mrp: 14100, warranty: "60 months", tone: "yellow" },
  { name: "Luminous Solar SLT 100", brand: "Luminous", group: "SOL100", price: 12999, mrp: 14600, warranty: "60 months", tone: "violet" },
  { name: "Exide Solar 6LMS100L", brand: "Exide", group: "SOL100", price: 12349, mrp: 13900, warranty: "60 months", tone: "blue", tag: "Best seller" },
  { name: "Livguard Solar 150Ah", brand: "Livguard", group: "SOL150", price: 17499, mrp: 19600, warranty: "60 months", tone: "yellow", tag: "Best seller" },
  { name: "Luminous Solar SLT 150", brand: "Luminous", group: "SOL150", price: 18199, mrp: 20400, warranty: "60 months", tone: "violet" },
  { name: "Exide Solar 6LMS150L", brand: "Exide", group: "SOL150", price: 17099, mrp: 19200, warranty: "60 months", tone: "blue" },
  { name: "Livguard Solar 200Ah", brand: "Livguard", group: "SOL200", price: 22499, mrp: 25200, warranty: "60 months", tone: "yellow" },
  { name: "Luminous Solar SLT 200", brand: "Luminous", group: "SOL200", price: 23299, mrp: 26100, warranty: "60 months", tone: "violet" },
  { name: "Exide Solar 6LMS200L", brand: "Exide", group: "SOL200", price: 21999, mrp: 24700, warranty: "60 months", tone: "blue" },
];

export const groupSpec: Record<string, string> = {
  B20: "35 Ah · B20 (NS40) case · 320+ CCA",
  B24: "45 Ah · B24 (NS60) case · 380+ CCA",
  DIN44: "44 Ah · DIN44 (LN1) case · 420+ CCA",
  DIN50: "50 Ah · DIN50 (LN2) case · 480+ CCA",
  DIN60: "60 Ah · DIN60 (LN2) case · 570+ CCA",
  DIN65: "65 Ah · DIN65 (LN3) case · 620+ CCA",
  DIN74: "74 Ah · DIN74 (LN4) case · 660+ CCA",
  TW3: "3 Ah · 12V sealed VRLA",
  TW5: "5 Ah · 12V sealed VRLA",
  TW9: "9 Ah · 12V sealed VRLA",
  TW12: "12 Ah · 12V sealed VRLA",
  INV100: "100 Ah · tall tubular",
  INV150: "150 Ah · tall tubular",
  INV200: "200 Ah · tall tubular",
  SOL100: "100 Ah · solar tubular",
  SOL150: "150 Ah · solar tubular",
  SOL200: "200 Ah · solar tubular",
};

export const collectionCategories: Record<string, string> = { "car-batteries": "Car", "inverter-batteries": "Inverter", "two-wheeler-batteries": "Two-wheeler", "solar-batteries": "Solar" };

export type FinderCategory = { symbol: string; makeStep: string; modelStep: string; makeHeading: string; makeHint: string; modelHint: string; searchNoun: string; makes: FitMake[] };

export const finderCategories: Record<string, FinderCategory> = {
  Car: { symbol: "▱", makeStep: "Car brand", modelStep: "Car model", makeHeading: "Pick your car brand", makeHint: "Choose the manufacturer of your car.", modelHint: "Pick the exact variant so we match the right case size and terminal layout.", searchNoun: "car brands", makes: carMakes },
  "Two-wheeler": { symbol: "◉", makeStep: "Bike brand", modelStep: "Bike model", makeHeading: "Pick your bike brand", makeHint: "Choose the manufacturer of your two-wheeler.", modelHint: "Pick your exact ride so we match the right Ah rating.", searchNoun: "bike brands", makes: bikeMakes },
  Inverter: { symbol: "⌂", makeStep: "Inverter brand", modelStep: "Capacity", makeHeading: "Pick your inverter brand", makeHint: "Choose the brand of the inverter already at home.", modelHint: "Pick the VA rating printed on your inverter.", searchNoun: "inverter brands", makes: inverterMakes },
  Solar: { symbol: "☼", makeStep: "System brand", modelStep: "System size", makeHeading: "Pick your solar brand", makeHint: "Choose the brand of your solar system.", modelHint: "Pick the system size you have installed or planned.", searchNoun: "solar brands", makes: solarMakes },
};
