import type { FitModel } from "@/data/fitment";

export function inr(amount: number) {
  const digits = String(amount);
  if (digits.length <= 3) return `₹${digits}`;
  return `₹${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${digits.slice(-3)}`;
}

export function initials(name: string) { return name.split(" ").map(word => word[0]).join("").slice(0, 2).toUpperCase(); }

export function modelKeyOf(model: FitModel) { return `${model.name}|${model.fuel}|${model.years}`; }

export function groupKind(group: string) { return group.startsWith("TW") ? "two-wheeler" : group.startsWith("INV") ? "inverter" : group.startsWith("SOL") ? "solar" : "car"; }

export function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
