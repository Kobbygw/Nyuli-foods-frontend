import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isProductOutOfStock(
  product?: { availability?: string | null } | null
): boolean {
  const norm = (product?.availability || '').trim().toLowerCase();
  return norm === 'out of stock' || norm === 'unavailable' || norm === 'discontinued';
}

export interface ReorderResult {
  addedCount: number;
  skippedOutOfStock: string[];
  skippedMissing: string[];
}

export function loadOrderItemsIntoCart(
  lineItems: Array<{ productId: string; productName: string; cartons: number; packaging?: string }>,
  catalogProducts: Array<{ id: string; name: string; availability?: string; packaging?: string }>,
  addToCartWithQty: (productId: string, qty: number, unit?: string) => void
): ReorderResult {
  let addedCount = 0;
  const skippedOutOfStock: string[] = [];
  const skippedMissing: string[] = [];

  for (const item of lineItems) {
    const prod = catalogProducts.find((p) => p.id === item.productId);
    if (!prod) {
      skippedMissing.push(item.productName || item.productId);
      continue;
    }
    if (isProductOutOfStock(prod)) {
      skippedOutOfStock.push(prod.name);
      continue;
    }
    const qty = Math.max(1, Math.floor(Number(item.cartons) || 1));
    addToCartWithQty(prod.id, qty, prod.packaging || item.packaging || 'Cartons');
    addedCount += 1;
  }

  return { addedCount, skippedOutOfStock, skippedMissing };
}

export interface CargoLoadEstimate {
  totalKg: number;
  totalMetricTons: number;
  recommendedUnit: 'Air Cargo Pallet' | '20ft Reefer' | '40ft HC Reefer';
  unitCapacityKg: number;
  fillPercent: number;
}

export function calculateCargoLoad(
  items: Array<{ cartons: number; weightPerCarton?: number; pricingUnit?: string }>
): CargoLoadEstimate {
  let totalKg = 0;
  for (const item of items) {
    const qty = Math.max(0, Number(item.cartons) || 0);
    if (qty <= 0) continue;
    const rawWeight = item.weightPerCarton && item.weightPerCarton > 0 ? Number(item.weightPerCarton) : 10;
    const kgPerCarton =
      (item.pricingUnit || '').toLowerCase() === 'lb' ? rawWeight * 0.453592 : rawWeight;
    totalKg += qty * kgPerCarton;
  }

  const roundedKg = Math.round(totalKg * 10) / 10;
  const totalMetricTons = Math.round((roundedKg / 1000) * 100) / 100;

  let recommendedUnit: CargoLoadEstimate['recommendedUnit'] = '20ft Reefer';
  let unitCapacityKg = 13000;
  if (roundedKg <= 1500) {
    recommendedUnit = 'Air Cargo Pallet';
    unitCapacityKg = 1000;
  } else if (roundedKg <= 14500) {
    recommendedUnit = '20ft Reefer';
    unitCapacityKg = 13000;
  } else {
    recommendedUnit = '40ft HC Reefer';
    unitCapacityKg = 25000;
  }

  const fillPercent = unitCapacityKg > 0 ? Math.round((roundedKg / unitCapacityKg) * 100) : 0;

  return {
    totalKg: roundedKg,
    totalMetricTons,
    recommendedUnit,
    unitCapacityKg,
    fillPercent,
  };
}
