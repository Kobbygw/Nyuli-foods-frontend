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
