"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

type Product = {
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

const products: Product[] = [
  { name: "Amaron Hi Life 55B24R", category: "Car battery", price: "₹5,499", oldPrice: "₹6,300", discount: "13% off", spec: "45 Ah", feature: "55 months warranty", warranty: "55 months", tone: "olive", tag: "Best seller" },
  { name: "Exide Inva Tubular IT500", category: "Inverter battery", price: "₹15,800", oldPrice: "₹18,230", discount: "13% off", spec: "150 Ah", feature: "66 months warranty", warranty: "66 months", tone: "blue", tag: "Top rated" },
  { name: "SF Sonic Moto VRLA", category: "Two-wheeler battery", price: "₹1,249", oldPrice: "₹1,480", discount: "16% off", spec: "5 Ah", feature: "48 months warranty", warranty: "48 months", tone: "orange" },
  { name: "Luminous RC 18000", category: "Inverter battery", price: "₹17,900", oldPrice: "₹21,000", discount: "15% off", spec: "150 Ah", feature: "60 months warranty", warranty: "60 months", tone: "violet", tag: "New" },
  { name: "Bosch S4 60Ah", category: "Car battery", price: "₹6,499", oldPrice: "₹7,250", discount: "10% off", spec: "60 Ah", feature: "540 CCA", warranty: "48 months", tone: "teal" },
  { name: "Livguard Solar 100Ah", category: "Solar battery", price: "₹12,600", oldPrice: "₹14,100", discount: "11% off", spec: "100 Ah", feature: "Tubular technology", warranty: "60 months", tone: "yellow" },
];


type FitModel = { name: string; fuel: string; years: string; group: string };
type FitMake = { name: string; models: FitModel[] };
type FitBattery = { name: string; brand: string; group: string; price: number; mrp: number; warranty: string; tone: string; tag?: string };

const carMakes: FitMake[] = [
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

const bikeMakes: FitMake[] = [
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

const inverterMakes: FitMake[] = [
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

const solarMakes: FitMake[] = [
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

const fitBatteries: FitBattery[] = [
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

const groupSpec: Record<string, string> = {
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

const collectionCategories: Record<string, string> = { "car-batteries": "Car", "inverter-batteries": "Inverter", "two-wheeler-batteries": "Two-wheeler", "solar-batteries": "Solar" };

type FinderCategory = { symbol: string; makeStep: string; modelStep: string; makeHeading: string; makeHint: string; modelHint: string; searchNoun: string; makes: FitMake[] };

const finderCategories: Record<string, FinderCategory> = {
  Car: { symbol: "▱", makeStep: "Car brand", modelStep: "Car model", makeHeading: "Pick your car brand", makeHint: "Choose the manufacturer of your car.", modelHint: "Pick the exact variant so we match the right case size and terminal layout.", searchNoun: "car brands", makes: carMakes },
  "Two-wheeler": { symbol: "◉", makeStep: "Bike brand", modelStep: "Bike model", makeHeading: "Pick your bike brand", makeHint: "Choose the manufacturer of your two-wheeler.", modelHint: "Pick your exact ride so we match the right Ah rating.", searchNoun: "bike brands", makes: bikeMakes },
  Inverter: { symbol: "⌂", makeStep: "Inverter brand", modelStep: "Capacity", makeHeading: "Pick your inverter brand", makeHint: "Choose the brand of the inverter already at home.", modelHint: "Pick the VA rating printed on your inverter.", searchNoun: "inverter brands", makes: inverterMakes },
  Solar: { symbol: "☼", makeStep: "System brand", modelStep: "System size", makeHeading: "Pick your solar brand", makeHint: "Choose the brand of your solar system.", modelHint: "Pick the system size you have installed or planned.", searchNoun: "solar brands", makes: solarMakes },
};

function inr(amount: number) {
  const digits = String(amount);
  if (digits.length <= 3) return `₹${digits}`;
  return `₹${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${digits.slice(-3)}`;
}

function initials(name: string) { return name.split(" ").map(word => word[0]).join("").slice(0, 2).toUpperCase(); }
function modelKeyOf(model: FitModel) { return `${model.name}|${model.fuel}`; }
function groupKind(group: string) { return group.startsWith("TW") ? "two-wheeler" : group.startsWith("INV") ? "inverter" : group.startsWith("SOL") ? "solar" : "car"; }
function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const props = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, ReactNode> = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.25 4.25"/></>,
    cart: <><path d="M3 4h2l1.7 10.2a2 2 0 0 0 2 1.7h8.8a2 2 0 0 0 1.95-1.55L21 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M4.8 20c.7-3.2 3.3-5 7.2-5s6.5 1.8 7.2 5"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    bolt: <path d="m13 2-8 12h6l-1 8 9-13h-6l0-7Z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    truck: <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="1.8"/></>,
    shield: <path d="M12 3 20 6v5c0 5.2-3.4 8.6-8 10-4.6-1.4-8-4.8-8-10V6l8-3Z"/>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    phone: <path d="M8 3h3l1.5 4-2 1.4a15 15 0 0 0 5 5l1.4-2 4 1.5v3c0 1.1-.9 2-2 2C10.2 17.9 6.1 13.8 6.1 5.1c0-1.1.8-2 1.9-2.1Z"/>,
    heart: <path d="M20.8 8.6c0 5.2-8.8 10.5-8.8 10.5S3.2 13.8 3.2 8.6A4.4 4.4 0 0 1 12 8a4.4 4.4 0 0 1 8.8.6Z"/>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    minus: <path d="M5 12h14"/>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    filter: <path d="M4 6h16M7 12h10m-7 6h4"/>,
  };
  return <svg {...props} aria-hidden="true">{paths[name] || paths.bolt}</svg>;
}

function Logo() {
  return <Link href="/" className="logo" aria-label="Voltloop home"><span className="logo-orbit"><i/></span><span>volt<span>loop</span></span></Link>;
}

function BatteryVisual({ tone = "olive", compact = false }: { tone?: string; compact?: boolean }) {
  return <div className={`classic-battery ${tone} ${compact ? "compact" : ""}`} aria-label="Battery illustration">
    <i className="battery-top battery-top-left"/><i className="battery-top battery-top-right"/><span className="battery-grip"/>
    <div className="classic-battery-face"><b>VOLT<br/><em>LOOP</em></b><span><Icon name="bolt" size={18}/> 12V</span><div className="charge-lines"><i/><i/><i/></div></div>
  </div>;
}

export function StoreShell({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  if (admin) return <div className="admin-shell">{children}</div>;
  return <div className="battery-store">
    <div className="announcement"><span><Icon name="bolt" size={13}/> Bengaluru&apos;s battery replacement desk</span><span className="announce-right">Genuine batteries · Free installation · Old battery exchange</span></div>
    <header className="header"><Logo/><nav className="desktop-nav"><Link href="/collections/car-batteries">Car batteries</Link><Link href="/collections/inverter-batteries">Inverter batteries</Link><Link href="/collections/two-wheeler-batteries">Two-wheeler</Link><Link href="/collections/solar-batteries">Solar</Link><Link href="/deals">Offers</Link></nav><div className="header-actions"><button className="header-icon search-trigger" aria-label="Search"><Icon name="search"/></button><Link className="header-icon desktop-user" href="/account" aria-label="Account"><Icon name="user"/></Link><Link className="header-cart" href="/cart"><Icon name="cart"/><b>0</b></Link><button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Icon name={menuOpen ? "close" : "menu"}/></button></div>{menuOpen && <nav className="mobile-nav"><Link href="/collections/car-batteries" onClick={() => setMenuOpen(false)}>Car batteries</Link><Link href="/collections/inverter-batteries" onClick={() => setMenuOpen(false)}>Inverter batteries</Link><Link href="/collections/two-wheeler-batteries" onClick={() => setMenuOpen(false)}>Two-wheeler batteries</Link><Link href="/collections/solar-batteries" onClick={() => setMenuOpen(false)}>Solar batteries</Link><Link href="/deals" onClick={() => setMenuOpen(false)}>Offers</Link></nav>}</header>
    {children}
    <Footer/>
  </div>;
}

function Eyebrow({ children }: { children: ReactNode }) { return <span className="eyebrow"><i/>{children}</span>; }
function SectionTitle({ eyebrow, title, link }: { eyebrow: string; title: string; link?: string }) { return <div className="section-title"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2></div>{link && <Link href={link} className="text-link">View all <Icon name="arrow" size={16}/></Link>}</div>; }

export function HomePage() {
  return <main>
    <section className="battery-hero"><div className="battery-hero-pattern"/><div className="battery-hero-copy"><Eyebrow>BATTERY REPLACEMENT, MADE EASY</Eyebrow><h1>Power that<br/><em>shows up.</em></h1><p>Shop genuine car, inverter, two-wheeler and solar batteries with clear prices, doorstep delivery and certified installation.</p><div className="hero-actions"><Link className="button button-lime" href="/products">Shop batteries <Icon name="arrow"/></Link><Link className="button button-ghost" href="/battery-finder">Find the right fit</Link></div><div className="hero-trust"><span><Icon name="check" size={16}/> 100% genuine products</span><span><Icon name="check" size={16}/> Transparent exchange value</span></div></div><div className="battery-hero-product"><div className="hero-sun"/><div className="hero-rings"/><BatteryVisual/><div className="hero-floating battery-float-one"><Icon name="shield" size={18}/><div><b>Up to 66 months</b><small>manufacturer warranty</small></div></div><div className="hero-floating battery-float-two"><Icon name="truck" size={18}/><div><b>Installed today</b><small>in Bengaluru</small></div></div><span className="hero-product-label">BUILT FOR<br/>EVERYDAY POWER</span></div></section>
    <section className="replacement-strip"><div><span><Icon name="search"/></span><div><b>Find your exact battery</b><p>Match by vehicle, brand or capacity.</p></div></div><div className="replacement-tabs"><button className="active">Car</button><button>Inverter</button><button>Two-wheeler</button></div><div className="replacement-input"><span>What do you need power for?</span><Link href="/battery-finder">Start finder <Icon name="arrow"/></Link></div></section>
    <section className="content-section battery-categories"><SectionTitle eyebrow="SHOP BY BATTERY TYPE" title="The right power for every need" link="/products"/><div className="battery-category-grid">{[["Car batteries", "Quick doorstep replacement", "▱", "car-batteries"], ["Inverter batteries", "Long backup for home", "⌂", "inverter-batteries"], ["Two-wheeler batteries", "Start every ride right", "◉", "two-wheeler-batteries"], ["Solar batteries", "Store more sunshine", "☼", "solar-batteries"]].map(([title, copy, mark, href], i) => <Link href={`/collections/${href}`} className={`battery-category category-${i}`} key={title}><span>{mark}</span><div><h3>{title}</h3><p>{copy}</p></div><i><Icon name="arrow" size={15}/></i></Link>)}</div></section>
    <section className="content-section product-section"><SectionTitle eyebrow="MOST CHOSEN IN BENGALURU" title="Batteries people rely on" link="/products"/><div className="battery-product-grid">{products.slice(0, 4).map(product => <ProductCard product={product} key={product.name}/>)}</div></section>
    <section className="exchange-banner"><div><Eyebrow>REPLACE, RECYCLE, REWARD</Eyebrow><h2>Your old battery<br/>still has <em>value.</em></h2><p>Exchange it when you buy a new one, get a fair instant estimate, and let us recycle it responsibly.</p><Link href="/products" className="button button-lime">Explore exchange offers <Icon name="arrow"/></Link></div><div className="exchange-visual"><span className="exchange-loop">↻</span><BatteryVisual tone="orange"/><div><b>₹500–₹3,000</b><small>estimated exchange value</small></div></div></section>
    <section className="content-section confidence-section"><SectionTitle eyebrow="WHY VOLTLOOP" title="Battery shopping without the guesswork"/><div className="confidence-grid"><InfoCard icon="truck" title="Delivery that keeps up" text="Same-day slots across Bengaluru for eligible products."/><InfoCard icon="shield" title="Genuine, always" text="Only manufacturer-backed batteries and warranties."/><InfoCard icon="bolt" title="Expert installation" text="Trained technicians at your doorstep, when you need them."/></div></section>
    <section className="content-section guide-section"><div className="guide-heading"><Eyebrow>BATTERY NOTES</Eyebrow><h2>Power, explained simply.</h2><p>Practical guides to buying, maintaining and getting more from your battery.</p><Link className="text-link" href="/blog">Read all guides <Icon name="arrow" size={16}/></Link></div><div className="guide-cards"><article><span>CAR CARE</span><h3>Five signs your car battery needs replacing</h3><Link href="/blog/car-battery-care">Read guide <Icon name="arrow" size={15}/></Link></article><article><span>HOME BACKUP</span><h3>How to choose the right inverter battery capacity</h3><Link href="/blog/inverter-battery-guide">Read guide <Icon name="arrow" size={15}/></Link></article></div></section>
  </main>;
}

function InfoCard({ icon, title, text }: { icon: string; title: string; text: string }) { return <article><span><Icon name={icon}/></span><h3>{title}</h3><p>{text}</p></article>; }
function ProductCard({ product }: { product: Product }) { return <article className="battery-product"><div className={`battery-product-art ${product.tone}`}>{product.tag && <span>{product.tag}</span>}<button aria-label="Save product"><Icon name="heart" size={16}/></button><BatteryVisual tone={product.tone} compact/></div><div className="battery-product-copy"><small>{product.category}</small><h3>{product.name}</h3><p>{product.spec}<i/> {product.feature}</p><div><strong>{product.price}</strong><del>{product.oldPrice}</del><b>{product.discount}</b></div><Link href={`/products/${product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>View details <Icon name="arrow" size={15}/></Link></div></article>; }

function Footer() { return <footer><div className="footer-top"><div className="footer-brand"><Logo/><p>Genuine battery power, delivered with confidence across Bengaluru.</p><span><Icon name="phone" size={15}/> Need help? <b>080 6100 4100</b></span></div><div><h4>Shop</h4><Link href="/collections/car-batteries">Car batteries</Link><Link href="/collections/inverter-batteries">Inverter batteries</Link><Link href="/collections/two-wheeler-batteries">Two-wheeler</Link><Link href="/collections/solar-batteries">Solar batteries</Link></div><div><h4>Support</h4><Link href="/battery-finder">Battery finder</Link><Link href="/track-order">Track order</Link><Link href="/warranty">Warranty</Link><Link href="/faq">FAQs</Link></div><div className="footer-news"><h4>Stay charged</h4><p>Care tips and offers, straight to your inbox.</p><div><input placeholder="Your email address" aria-label="Email address"/><button aria-label="Subscribe"><Icon name="arrow" size={16}/></button></div></div></div><div className="footer-bottom"><span>© 2026 Voltloop Batteries Pvt. Ltd.</span><div><Link href="/privacy-policy">Privacy</Link><Link href="/terms-conditions">Terms</Link><Link href="/shipping-returns">Shipping & returns</Link></div><span>Made for Bengaluru <i>●</i></span></div></footer>; }

function Breadcrumb({ items }: { items: string[] }) { return <div className="breadcrumb"><Link href="/">Home</Link>{items.map(item => <span key={item}><i>/</i>{item}</span>)}</div>; }

export function RoutePage({ path }: { path: string }) {
  const [first, second] = path.split("/").filter(Boolean);
  if (first === "admin") return <AdminPage page={second || "dashboard"}/>;
  if (first === "battery-finder") return <FinderPage/>;
  if (first === "compare") return <ComparePage/>;
  if (["cart", "checkout", "track-order"].includes(first)) return <PurchasePage page={first}/>;
  if (["login", "register", "forgot-password", "reset-password"].includes(first)) return <AuthPage page={first}/>;
  if (first === "account") return <AccountPage page={second || "overview"}/>;
  if (first === "products" && second) return <ProductDetail product={products.find(p => second.includes(p.name.toLowerCase().split(" ")[0])) || products[0]}/>;
  if (["products", "collections", "brands", "search", "deals", "new-arrivals"].includes(first)) return <CatalogPage section={first} slug={second}/>;
  return <ContentPage page={first || "about"}/>;
}

function CatalogPage({ section, slug }: { section: string; slug?: string }) {
  const [sort, setSort] = useState("Featured");
  const title = section === "deals" ? "Battery deals, on now" : section === "brands" ? "Brands we trust" : section === "new-arrivals" ? "New arrivals" : slug ? slug.replace(/-/g, " ") : "All batteries";
  const copy = section === "deals" ? "Clear prices on genuine batteries, including exchange offers." : section === "brands" ? "Manufacturer-backed power for every car, ride and home." : "Find a reliable battery for every everyday power need.";
  const fitCategory = section === "collections" && slug ? collectionCategories[slug] : undefined;
  const fitConfig = fitCategory ? finderCategories[fitCategory] : undefined;

  const browse = <>
    {fitConfig && <div className="fitment-or"><span>or browse the full range</span></div>}
    <div className="catalog-toolbar"><button><Icon name="filter" size={15}/> Filters</button><span><b>48 products</b> ready for Bengaluru</span><label>Sort <select value={sort} onChange={e => setSort(e.target.value)}><option>Featured</option><option>Price: low to high</option><option>Best rated</option></select></label></div>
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
            <VehicleFinder key={fitCategory} lockedCategory={fitCategory}>{browse}</VehicleFinder>
          </>
        : browse}
  </main>;
}

function ProductDetail({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  return <main className="page-wrap product-page-new"><Breadcrumb items={[product.category, product.name]}/><section className="product-detail-new"><div><div className={`product-main-art ${product.tone}`}><BatteryVisual tone={product.tone}/><span>360° product view</span></div><div className="product-thumbs"><button className="active"><BatteryVisual tone={product.tone} compact/></button><button>▧</button><button>◉</button></div></div><div className="product-detail-copy"><Eyebrow>{product.category} · IN STOCK</Eyebrow><h1>{product.name}</h1><p className="rating">★ 4.8 <u>24 verified reviews</u></p><div className="detail-price"><strong>{product.price}</strong><del>{product.oldPrice}</del><b>{product.discount}</b></div><small>Inclusive of all taxes. Exchange value is shown at checkout.</small><div className="capacity-options"><b>Capacity</b><div><button className="selected">{product.spec}</button><button>Higher capacity</button></div></div><div className="delivery-card"><span><Icon name="pin"/></span><div><b>Delivery & installation in Bengaluru</b><p>Enter your pincode to see your earliest slot.</p></div><button>Check</button></div><div className="buy-row"><div className="quantity"><button onClick={() => setQuantity(Math.max(1, quantity - 1))}><Icon name="minus" size={15}/></button><b>{quantity}</b><button onClick={() => setQuantity(quantity + 1)}><Icon name="plus" size={15}/></button></div><Link href="/cart" className="button button-dark wide">Add to cart <Icon name="cart" size={17}/></Link></div><div className="product-assurances"><span><Icon name="truck" size={16}/> Free delivery</span><span><Icon name="shield" size={16}/> {product.warranty} warranty</span><span><Icon name="bolt" size={16}/> Certified installation</span></div></div></section><section className="product-detail-lower"><div><Eyebrow>RELIABLE EVERYDAY POWER</Eyebrow><h2>Made for the moments<br/>you cannot put on hold.</h2><p>Every Voltloop battery is genuine, performance-checked and supported with simple installation and exchange options.</p></div><div className="spec-table"><h3>Technical specifications</h3>{[["Battery capacity", product.spec], ["Battery type", product.category], ["Warranty", product.warranty], ["Installation", "Included in Bengaluru"], ["Old battery exchange", "Available"], ["GST", "Included in price"]].map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div></section></main>;
}

function VehicleFinder({ lockedCategory = "", children }: { lockedCategory?: string; children?: ReactNode }) {
  const [category, setCategory] = useState(lockedCategory);
  const [makeName, setMakeName] = useState("");
  const [modelKey, setModelKey] = useState("");
  const [query, setQuery] = useState("");

  const locked = Boolean(lockedCategory);
  const config = finderCategories[category];
  const make = config ? config.makes.find(item => item.name === makeName) : undefined;
  const model = make ? make.models.find(item => modelKeyOf(item) === modelKey) : undefined;
  const stage = !config ? 1 : !make ? 2 : !model ? 3 : 4;
  const matches = model ? fitBatteries.filter(battery => battery.group === model.group) : [];
  const term = query.trim().toLowerCase();

  function chooseCategory(name: string) { setCategory(name); setMakeName(""); setModelKey(""); setQuery(""); }
  function chooseMake(name: string) { setMakeName(name); setModelKey(""); setQuery(""); }
  function chooseModel(item: FitModel) { setModelKey(modelKeyOf(item)); setQuery(""); }
  function reset() { chooseCategory(lockedCategory); }

  const steps = locked && config
    ? [config.makeStep, config.modelStep, "Batteries"]
    : ["Vehicle type", config ? config.makeStep : "Brand", config ? config.modelStep : "Model", "Batteries"];
  const stepOffset = locked ? 1 : 0;

  return <>
    <section className="finder-wizard-new">
      <div className="finder-steps">
        {steps.map((label, i) => <div className={stage >= i + 1 + stepOffset ? "active" : ""} key={label}><i>{i + 1}</i><span>{label}</span></div>)}
      </div>

      {stage > (locked ? 2 : 1) && <div className="finder-trail">
        {!locked && <button onClick={reset}><Icon name="check" size={12}/> {category}</button>}
        {make && <button onClick={() => chooseCategory(category)}><Icon name="check" size={12}/> {make.name}</button>}
        {make && model && <button onClick={() => chooseMake(make.name)}><Icon name="check" size={12}/> {model.name} {model.fuel}</button>}
        <button className="finder-trail-reset" onClick={reset}>Start again</button>
      </div>}

      <div className="finder-body">
        {stage === 1 && <>
          <Eyebrow>STEP 01</Eyebrow>
          <h2>What needs a new battery?</h2>
          <p className="finder-hint">Choose a category to see the brands we carry fitment data for.</p>
          <div className="finder-options">
            {Object.entries(finderCategories).map(([name, item]) => <button key={name} onClick={() => chooseCategory(name)}>
              <span>{item.symbol}</span>{name}
            </button>)}
          </div>
        </>}

        {stage === 2 && config && <>
          <Eyebrow>STEP {locked ? "01" : "02"}</Eyebrow>
          <h2>{config.makeHeading}</h2>
          <p className="finder-hint">{config.makeHint}</p>
          <label className="finder-search"><Icon name="search" size={16}/>
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${config.makes.length} ${config.searchNoun}`}/>
          </label>
          <div className="brand-picker">
            {config.makes.filter(item => item.name.toLowerCase().includes(term)).map(item => <button key={item.name} onClick={() => chooseMake(item.name)}>
              <span>{initials(item.name)}</span>
              <b>{item.name}</b>
              <small>{item.models.length} {item.models.length === 1 ? "option" : "options"}</small>
            </button>)}
          </div>
          {config.makes.filter(item => item.name.toLowerCase().includes(term)).length === 0 && <p className="finder-empty">No brand matches “{query}”. <button className="reset-link" onClick={() => setQuery("")}>Clear search</button></p>}
          {!locked && <div className="finder-controls"><button className="button button-light" onClick={reset}>Back</button></div>}
        </>}

        {stage === 3 && config && make && <>
          <Eyebrow>STEP {locked ? "02" : "03"}</Eyebrow>
          <h2>Which {make.name} do you have?</h2>
          <p className="finder-hint">{config.modelHint}</p>
          <label className="finder-search"><Icon name="search" size={16}/>
            <input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${make.models.length} ${make.name} ${config.modelStep.toLowerCase()}s`}/>
          </label>
          <div className="model-picker">
            {make.models.filter(item => `${item.name} ${item.fuel}`.toLowerCase().includes(term)).map(item => <button key={modelKeyOf(item)} onClick={() => chooseModel(item)}>
              <div><b>{item.name}</b><small>{item.fuel} · {item.years}</small></div>
              <em>{groupSpec[item.group].split(" · ")[0]}</em>
              <Icon name="chevron" size={17}/>
            </button>)}
          </div>
          {make.models.filter(item => `${item.name} ${item.fuel}`.toLowerCase().includes(term)).length === 0 && <p className="finder-empty">Nothing matches “{query}”. <button className="reset-link" onClick={() => setQuery("")}>Clear search</button></p>}
          <div className="finder-controls"><button className="button button-light" onClick={() => chooseCategory(category)}>Back to brands</button></div>
        </>}

        {stage === 4 && config && make && model && <>
          <Eyebrow>YOUR MATCHES</Eyebrow>
          <h2>{matches.length} batteries fit your {make.name} {model.name}.</h2>
          <div className="fitment-summary">
            <span><Icon name="check" size={17}/></span>
            <div>
              <b>{make.name} {model.name} · {model.fuel}</b>
              <small>{model.years} · needs {groupSpec[model.group]}</small>
            </div>
            <button className="reset-link" onClick={() => chooseMake(make.name)}>Change {config.modelStep.toLowerCase()}</button>
          </div>
          <div className="fitment-results">
            {matches.map(battery => <article className="fitment-card" key={battery.name}>
              <div className={`fitment-art ${battery.tone} kind-${groupKind(battery.group)}`}>
                {battery.tag && <span>{battery.tag}</span>}
                <BatteryVisual tone={battery.tone} compact/>
              </div>
              <div className="fitment-copy">
                <small>{battery.brand}</small>
                <h3>{battery.name}</h3>
                <p>{groupSpec[battery.group]}</p>
                <div className="fitment-facts">
                  <span><Icon name="check" size={12}/> Confirmed fit</span>
                  <span><Icon name="shield" size={12}/> {battery.warranty} warranty</span>
                  <span><Icon name="truck" size={12}/> Free installation</span>
                </div>
                <div className="fitment-price">
                  <strong>{inr(battery.price)}</strong>
                  <del>{inr(battery.mrp)}</del>
                  <b>{Math.round((1 - battery.price / battery.mrp) * 100)}% off</b>
                </div>
                <div className="fitment-actions">
                  <Link className="button button-dark" href={`/products/${slugify(battery.name)}`}>View battery <Icon name="arrow"/></Link>
                  <Link className="button button-light" href="/cart">Add to cart</Link>
                </div>
              </div>
            </article>)}
          </div>
          <div className="finder-controls">
            <button className="button button-light" onClick={() => chooseMake(make.name)}>Back to models</button>
            <button className="reset-link" onClick={reset}>Start again</button>
          </div>
        </>}
      </div>
    </section>
    {!model && children}
  </>;
}

function FinderPage() {
  return <main className="finder-page">
    <Breadcrumb items={["Battery finder"]}/>
    <section className="finder-page-intro">
      <Eyebrow>THE NO-GUESSWORK FINDER</Eyebrow>
      <h1>Find the battery<br/><em>built for you.</em></h1>
      <p>Pick what needs power, choose the brand, then the exact model — we will show only the batteries that actually fit.</p>
    </section>
    <VehicleFinder/>
  </main>;
}

function ComparePage() { return <main className="page-wrap"><Breadcrumb items={["Compare batteries"]}/><section className="page-head"><Eyebrow>MAKE A CLEAR CHOICE</Eyebrow><h1>Compare batteries,<br/><em>side by side.</em></h1><p>Review capacity, warranty and fit in one simple place.</p></section><div className="compare-grid"><div className="compare-labels"><div className="compare-header"><span>Compare up to four</span><h3>Specifications</h3></div>{["Price", "Capacity", "Type", "Warranty", "Installation", "Exchange"].map(label => <b key={label}>{label}</b>)}</div>{products.slice(0, 3).map(product => <div className="compare-product" key={product.name}><div className={`compare-heading ${product.tone}`}><button aria-label="Remove product"><Icon name="close" size={14}/></button><BatteryVisual tone={product.tone} compact/><small>{product.category}</small><h3>{product.name}</h3></div><strong>{product.price}</strong><span>{product.spec}</span><span>{product.category}</span><span>{product.warranty}</span><span>Included</span><span>Available</span></div>)}</div></main>; }

function PurchasePage({ page }: { page: string }) { if (page === "track-order") return <main className="simple-page"><Breadcrumb items={["Track order"]}/><div className="track-card"><Eyebrow>ORDER TRACKING</Eyebrow><h1>Where&apos;s my battery?</h1><p>Enter your order number and email address to see the latest delivery status.</p><label>Order number<input placeholder="e.g. VL-10284"/></label><label>Email address<input placeholder="you@example.com"/></label><button className="button button-dark wide">Track order <Icon name="arrow"/></button></div></main>; const checkout = page === "checkout"; return <main className="page-wrap purchase-page"><Breadcrumb items={[checkout ? "Checkout" : "Cart"]}/><div className="purchase-title"><Eyebrow>{checkout ? "SECURE CHECKOUT" : "YOUR CART"}</Eyebrow><h1>{checkout ? "Almost ready to power up." : "Your selected battery."}</h1></div><div className="purchase-grid"><section className="purchase-main">{checkout ? <CheckoutForm/> : <CartItem/>}</section><aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><b>{products[0].price}</b></div><div><span>Delivery & installation</span><b className="green-text">Free</b></div><div className="discount-line"><span>New customer offer</span><b>− ₹500</b></div><hr/><div className="total-line"><span>Total</span><strong>₹4,999</strong></div><small>Inclusive of GST</small><Link href={checkout ? "/checkout/success/VL-10284" : "/checkout"} className="button button-dark wide">{checkout ? "Pay securely" : "Proceed to checkout"} <Icon name="arrow"/></Link><p className="summary-secure"><Icon name="shield" size={14}/> Encrypted, secure checkout</p></aside></div></main>; }
function CartItem() { return <><div className="cart-item"><div className="cart-image olive"><BatteryVisual compact/></div><div><small>{products[0].category}</small><h3>{products[0].name}</h3><p>{products[0].spec} · {products[0].warranty} warranty</p><button className="remove-link">Remove</button></div><div className="cart-qty"><button>−</button><b>1</b><button>+</button></div><strong>{products[0].price}</strong></div><div className="exchange-box"><span><Icon name="bolt"/></span><div><b>Have an old battery to exchange?</b><p>Receive a fair estimate before you pay.</p></div><Icon name="chevron" size={17}/></div><Link className="continue-shopping" href="/products">← Continue shopping</Link></>; }
function CheckoutForm() { return <><h2>Delivery details</h2><div className="form-grid"><label>First name<input placeholder="First name"/></label><label>Last name<input placeholder="Last name"/></label><label className="full">Mobile number<input placeholder="+91"/></label><label className="full">Delivery address<input placeholder="Flat, street, locality"/></label><label>City<input value="Bengaluru" readOnly/></label><label>Pincode<input placeholder="560001"/></label></div><h2>Delivery method</h2><div className="delivery-choice selected"><span><Icon name="truck"/></span><div><b>Express installation</b><p>Today, 2:00–6:00 PM · Free</p></div><i>✓</i></div></>; }

function AuthPage({ page }: { page: string }) { const register = page === "register"; const recovery = page.includes("password"); return <main className="auth-page"><div className="auth-aside"><Logo/><div><Eyebrow>VOLTLOOP MEMBER</Eyebrow><h1>Battery care,<br/><em>in one place.</em></h1><p>Save your vehicles, track orders and keep warranties easy to find.</p></div></div><div className="auth-card"><Link href="/" className="back-home">← Back to shop</Link><Eyebrow>{recovery ? "ACCOUNT RECOVERY" : register ? "CREATE ACCOUNT" : "WELCOME BACK"}</Eyebrow><h1>{recovery ? "Let’s get you back in." : register ? "Start your Voltloop." : "Good to see you."}</h1><p>{recovery ? "We will send a reset link to your inbox." : "Your orders and warranties, all in one place."}</p>{register && <label>Full name<input placeholder="Your name"/></label>}<label>Email address<input placeholder="you@example.com"/></label>{!recovery && <label>Password<input type="password" placeholder="••••••••"/></label>}<button className="button button-dark wide">{recovery ? "Send reset link" : register ? "Create account" : "Sign in"} <Icon name="arrow"/></button></div></main>; }

function AccountPage({ page }: { page: string }) { const labels: Record<string, string> = { overview: "Your power, at a glance", orders: "My orders", warranty: "Warranty wallet", addresses: "Saved addresses", wishlist: "Wishlist", settings: "Account settings" }; return <main className="account-page"><Breadcrumb items={["My account", labels[page] || "My account"]}/><div className="account-layout"><aside className="account-nav"><div className="account-person"><span>AJ</span><div><b>Arjun Jain</b><small>arjun@voltloop.in</small></div></div>{Object.entries(labels).map(([href, label]) => <Link className={page === href ? "active" : ""} href={href === "overview" ? "/account" : `/account/${href}`} key={href}>{label}<Icon name="arrow" size={14}/></Link>)}</aside><section className="account-content"><Eyebrow>MY VOLTLOOP</Eyebrow><h1>{labels[page] || "My account"}</h1>{page === "overview" ? <><div className="account-stats"><div><span>Active warranties</span><b>02</b><small>All protected</small></div><div><span>Orders this year</span><b>03</b><small>Delivered</small></div><div><span>Power points</span><b>420</b><small>₹420 to use</small></div></div><div className="next-delivery"><span><Icon name="shield"/></span><div><small>YOUR LATEST WARRANTY</small><h3>{products[0].name}</h3><p>Active until 11 August 2030</p></div><Link href="/account/warranty">View wallet <Icon name="arrow" size={15}/></Link></div></> : <div className="account-empty"><span>⌁</span><h2>{labels[page]}</h2><p>Stage 1 UI is ready for your live account information in the next build phase.</p><Link className="button button-dark" href="/products">Explore batteries <Icon name="arrow"/></Link></div>}</section></div></main>; }

function ContentPage({ page }: { page: string }) { const content: Record<string, [string, string, string]> = { about: ["ABOUT VOLTLOOP", "The dependable way to buy a battery.", "Voltloop is a Bengaluru-born battery store built around simple choices, clear pricing and proper installation."], contact: ["CONTACT VOLTLOOP", "A helpful answer is close by.", "Get advice on the right battery, an order or a warranty from our power desk."], warranty: ["WARRANTY", "Protection that keeps up with you.", "Manufacturer warranty made clear and easy to keep track of."], "shipping-returns": ["DELIVERY & RETURNS", "Straightforward from checkout to doorstep.", "How delivery, installation, old battery exchange and returns work."], faq: ["HELP CENTRE", "Questions? Let’s get you powered.", "Quick answers about fit, installation, exchange and payments."], blog: ["BATTERY NOTES", "Smarter battery ownership starts here.", "Simple practical guides for cars, homes and two-wheelers."], "privacy-policy": ["PRIVACY", "Your data stays in your control.", "A clear explanation of what we collect and why."], "terms-conditions": ["TERMS", "The fine print, in plain language.", "The terms that apply when you shop with Voltloop."] };
  const [eyebrow, title, intro] = content[page] || content.about;
  if (page === "faq") return <main className="content-page"><Breadcrumb items={["FAQs"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="faq-list">{["How quickly can you install a battery?", "Do you take my old battery?", "How do I find the right car battery?", "What does the warranty cover?", "Can I pay on delivery?"].map((question, i) => <details key={question} open={i === 0}><summary>{question}<Icon name="plus" size={17}/></summary><p>Our Bengaluru power team confirms compatibility and a fitting slot before every order. Eligible batteries can be delivered and installed on the same day.</p></details>)}</div></main>;
  if (page === "blog") return <main className="content-page"><Breadcrumb items={["Battery notes"]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><div className="blog-grid">{["Five signs your car battery needs replacement", "Choosing the right inverter battery for your home", "How old-battery exchange works"].map((title, i) => <article key={title} className={`post-card post-${i}`}><span>{i === 0 ? "CAR CARE" : i === 1 ? "HOME POWER" : "BUYING GUIDE"}</span><div><small>{5 + i * 2} min read</small><h2>{title}</h2><Link href={`/blog/${i + 1}`}>Read note <Icon name="arrow" size={15}/></Link></div></article>)}</div></main>;
  return <main className="content-page"><Breadcrumb items={[page.replace(/-/g, " ")]}/><section className="content-hero"><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{intro}</p></section><article className="legal-copy"><h2>What this means for you</h2><p>Voltloop exists to make battery shopping clear and manageable. This Stage 1 page is ready for your final approved content before launch.</p><h3>Simple, transparent support</h3><p>We believe every replacement should come with clear information, a fair price and a real person to call if you need help.</p><h3>Made for everyday power</h3><p>Catalogue, delivery and warranty information will connect to live data during the functional development phase.</p></article></main>;
}

function AdminPage({ page }: { page: string }) { const label = page === "dashboard" ? "Overview" : page.replace(/-/g, " "); return <div className="admin-app"><aside className="admin-sidebar"><Logo/><span className="admin-workspace">VOLTLOOP · ADMIN</span><nav>{[["dashboard", "Overview"], ["orders", "Orders"], ["products", "Catalogue"], ["inventory", "Inventory"], ["customers", "Customers"], ["fitment", "Fitment"], ["content", "Content"], ["reports", "Reports"], ["settings", "Settings"]].map(([href, text]) => <Link className={page === href ? "active" : ""} href={href === "dashboard" ? "/admin" : `/admin/${href}`} key={href}>{text}</Link>)}</nav><div className="admin-profile"><span>AJ</span><div><b>Arjun Jain</b><small>Super admin</small></div></div></aside><section className="admin-content"><header className="admin-header"><div><Eyebrow>ADMIN / {label}</Eyebrow><h1>{label}</h1></div><Link href="/" className="admin-avatar">AJ</Link></header>{page === "dashboard" ? <><div className="metric-grid">{[["Revenue today", "₹84,550", "+12.5%"], ["Orders today", "12", "+3"], ["Average order", "₹12,840", "+8.2%"], ["Low stock", "08", "Needs attention"]].map(([label, value, meta]) => <div className="metric" key={label}><span>{label}</span><b>{value}</b><small>{meta}</small></div>)}</div><div className="admin-panel dashboard-panel"><h2>Recent orders</h2>{products.slice(0, 3).map((product, i) => <div className="admin-row" key={product.name}><span>#{10284 - i}</span><b>{product.name}</b><span>{product.price}</span><i>Paid</i></div>)}</div></> : <div className="admin-panel admin-placeholder"><span>◌</span><h2>{label}</h2><p>This module&apos;s Stage 1 UI is ready to be connected to store data.</p><button className="button button-dark">Save changes <Icon name="arrow"/></button></div>}</section></div>; }
