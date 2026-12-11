import { CartItem, CurrencyType, OrderLineItem, PricingUnit, Product } from '@/types';

export const PRICING_UNIT_LABELS: Record<PricingUnit, string> = {
  kg: 'kg',
  lb: 'lb',
  carton: 'carton',
  bag: 'bag',
};

export function formatMoney(amount: number | null | undefined, currency: CurrencyType): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Quote on Proforma';
  }
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'GHS' ? `GH₵ ${formatted}` : `$${formatted}`;
}

export function getProductBaseUnitPrice(
  product: Product | undefined,
  currency: CurrencyType
): number | null {
  if (!product) return null;
  const val = currency === 'GHS' ? product.priceGhs : product.priceUsd;
  return typeof val === 'number' && val > 0 ? val : null;
}

export function getProductWholesaleUnitPrice(
  product: Product | undefined,
  currency: CurrencyType
): number | null {
  if (!product) return null;
  const val = currency === 'GHS' ? product.wholesalePriceGhs : product.wholesalePriceUsd;
  return typeof val === 'number' && val > 0 ? val : null;
}

function normalizePricingUnit(raw?: string | null): PricingUnit {
  const cleaned = (raw || 'kg').trim().toLowerCase();
  if (cleaned === 'kg' || cleaned === 'lb' || cleaned === 'carton' || cleaned === 'bag') {
    return cleaned;
  }
  return 'kg';
}

export function formatProductRateSummary(
  product: Product,
  currency: CurrencyType,
  allowWholesale = true
): {
  unitRateLabel: string | null;
  cartonRateLabel: string | null;
  wholesaleLabel: string | null;
} {
  const isQuoteOnly = (product.priceMode || '').trim().toLowerCase() === 'request a quote';
  if (isQuoteOnly) {
    return { unitRateLabel: null, cartonRateLabel: null, wholesaleLabel: null };
  }
  const unit = normalizePricingUnit(product.pricingUnit);
  const isWeight = unit === 'kg' || unit === 'lb';
  const weight = isWeight && product.weightPerCarton && product.weightPerCarton > 0 ? product.weightPerCarton : 1;
  const base = getProductBaseUnitPrice(product, currency);
  const bulk = allowWholesale ? getProductWholesaleUnitPrice(product, currency) : null;
  const bulkMin = allowWholesale ? product.wholesaleMinCartons : null;

  if (!base) {
    return { unitRateLabel: null, cartonRateLabel: null, wholesaleLabel: null };
  }

  const unitRateLabel = `${formatMoney(base, currency)} / ${unit}`;
  const cartonPrice = Math.round(base * weight * 100) / 100;
  const cartonRateLabel = isWeight
    ? `${formatMoney(cartonPrice, currency)} / ${weight} ${unit} carton`
    : `${formatMoney(base, currency)} / ${unit}`;

  const wholesaleLabel =
    allowWholesale && bulk && bulkMin && bulkMin > 0
      ? `${formatMoney(bulk, currency)}/${unit} for ${bulkMin}+ cartons`
      : null;

  return { unitRateLabel, cartonRateLabel, wholesaleLabel };
}

export function formatPublicProductPricing(product: Product): {
  hasPublicPrice: boolean;
  compactLabel: string | null;
  wholesaleCompactLabel: string | null;
  ghs: ReturnType<typeof formatProductRateSummary>;
  usd: ReturnType<typeof formatProductRateSummary>;
  fallbackLabel: string;
} {
  const ghs = formatProductRateSummary(product, 'GHS', true);
  const usd = formatProductRateSummary(product, 'USD', true);
  const isQuoteOnly = (product.priceMode || '').trim().toLowerCase() === 'request a quote';

  if (!isQuoteOnly && (ghs.unitRateLabel || usd.unitRateLabel)) {
    const parts = [ghs.unitRateLabel, usd.unitRateLabel].filter(Boolean) as string[];
    const bulkParts = [ghs.wholesaleLabel, usd.wholesaleLabel].filter(Boolean) as string[];
    return {
      hasPublicPrice: true,
      compactLabel: parts.join(' · '),
      wholesaleCompactLabel: bulkParts.length > 0 ? bulkParts.join(' · ') : null,
      ghs,
      usd,
      fallbackLabel: '',
    };
  }

  return {
    hasPublicPrice: false,
    compactLabel: null,
    wholesaleCompactLabel: null,
    ghs,
    usd,
    fallbackLabel: product.priceMode || 'Request a Quote',
  };
}

export function calculateProductLine(
  product: Product,
  cartons: number,
  currency: CurrencyType,
  allowWholesale = true,
  aggregatedCartonsForTier?: number
): OrderLineItem {
  const qty = Math.max(1, Math.floor(Number(cartons) || 1));
  const tierQty =
    typeof aggregatedCartonsForTier === 'number' && aggregatedCartonsForTier > 0
      ? Math.max(qty, Math.floor(aggregatedCartonsForTier))
      : qty;
  const unit = normalizePricingUnit(product.pricingUnit);
  const isWeight = unit === 'kg' || unit === 'lb';
  const unitsPerCarton =
    isWeight && product.weightPerCarton && product.weightPerCarton > 0
      ? Number(product.weightPerCarton)
      : 1;
  const totalUnits = Math.round(qty * unitsPerCarton * 100) / 100;

  const isQuoteOnly = (product.priceMode || '').trim().toLowerCase() === 'request a quote';
  const basePrice = isQuoteOnly ? null : getProductBaseUnitPrice(product, currency);
  const bulkMin = allowWholesale && !isQuoteOnly ? product.wholesaleMinCartons || null : null;
  const bulkPrice = allowWholesale && !isQuoteOnly ? getProductWholesaleUnitPrice(product, currency) : null;

  let effectiveUnitPrice: number | null = null;
  let tierApplied: 'standard' | 'wholesale' | 'quote' = 'quote';

  if (allowWholesale && bulkMin && bulkMin > 0 && tierQty >= bulkMin && bulkPrice) {
    effectiveUnitPrice = Math.round(bulkPrice * 100) / 100;
    tierApplied = 'wholesale';
  } else if (basePrice) {
    effectiveUnitPrice = Math.round(basePrice * 100) / 100;
    tierApplied = 'standard';
  }

  if (effectiveUnitPrice === null) {
    return {
      productId: product.id,
      productName: product.name,
      hsCode: product.hsCode || '',
      packaging: product.packaging || 'Export Cartons',
      cartons: qty,
      pricingUnit: unit,
      unitsPerCarton,
      totalUnits,
      currency,
      unitPrice: null,
      pricePerCarton: null,
      lineTotal: null,
      tierApplied: 'quote',
    };
  }

  const pricePerCarton = Math.round(effectiveUnitPrice * unitsPerCarton * 100) / 100;
  const lineTotal = Math.round(effectiveUnitPrice * totalUnits * 100) / 100;

  return {
    productId: product.id,
    productName: product.name,
    hsCode: product.hsCode || '',
    packaging: product.packaging || 'Export Cartons',
    cartons: qty,
    pricingUnit: unit,
    unitsPerCarton,
    totalUnits,
    currency,
    unitPrice: effectiveUnitPrice,
    pricePerCarton,
    lineTotal,
    tierApplied,
  };
}

export function calculateCartPricing(
  cart: CartItem[],
  products: Product[],
  currency: CurrencyType,
  allowWholesale = true
): {
  lines: Array<{ cartItem: CartItem; product?: Product; line?: OrderLineItem }>;
  pricedSubtotal: number;
  hasUnpricedItems: boolean;
  allPriced: boolean;
  displayTotal: string;
} {
  let pricedSubtotal = 0;
  let hasUnpricedItems = false;

  // Aggregate quantities per SKU first so wholesale thresholds match backend calculate_order_pricing
  const skuQtyTotals = new Map<string, number>();
  for (const item of cart) {
    const q = Math.max(1, Math.floor(Number(item.qty) || 1));
    skuQtyTotals.set(item.productId, (skuQtyTotals.get(item.productId) || 0) + q);
  }

  const lines = cart.map((cartItem) => {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) {
      hasUnpricedItems = true;
      return { cartItem };
    }
    const aggregatedQty = skuQtyTotals.get(cartItem.productId) ?? cartItem.qty;
    const line = calculateProductLine(product, cartItem.qty, currency, allowWholesale, aggregatedQty);
    if (line.lineTotal === null) {
      hasUnpricedItems = true;
    } else {
      pricedSubtotal += line.lineTotal;
    }
    return { cartItem, product, line };
  });

  pricedSubtotal = Math.round(pricedSubtotal * 100) / 100;
  const allPriced = cart.length > 0 && !hasUnpricedItems && pricedSubtotal > 0;

  let displayTotal = `Quote on Proforma (${currency})`;
  if (allPriced) {
    displayTotal = formatMoney(pricedSubtotal, currency);
  } else if (pricedSubtotal > 0 && hasUnpricedItems) {
    displayTotal = `${formatMoney(pricedSubtotal, currency)} + Quote Items`;
  }

  return {
    lines,
    pricedSubtotal,
    hasUnpricedItems,
    allPriced,
    displayTotal,
  };
}
