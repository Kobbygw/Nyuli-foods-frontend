import {
  AccountType,
  Buyer,
  CurrencyType,
  DeliveryMethod,
  DocumentType,
  MarketType,
} from '@/types';
import {
  AIR_PARCEL_MILESTONES,
  DOMESTIC_MILESTONES,
  SHIPMENT_MILESTONES,
} from './constants';

export type BuyerTierKey =
  | 'ghana_individual'
  | 'ghana_company'
  | 'international_individual'
  | 'international_company';

export interface BuyerCapabilities {
  tierKey: BuyerTierKey;
  tierLabel: string;
  tierShortLabel: string;
  tierSummary: string;
  market: MarketType;
  accountType: AccountType;
  isDomestic: boolean;
  isIndividual: boolean;
  currency: CurrencyType;
  currencyLabel: string;
  // Ordering volume rules
  defaultCartonQty: number;
  minCartonQty: number;
  cartonStep: number;
  maxCartonQty: number | null;
  // Unlocked capabilities
  canUseSeaFreight: boolean;
  canUploadPO: boolean;
  canUseCommercialTerms: boolean;
  requiresPrepayment: boolean;
  allowedDocTypes: DocumentType[];
  milestones: readonly string[];
  // Tailored Buyer Portal navigation & labels
  navSectionLabel: string;
  navLabels: {
    dashboard: string;
    catalog: string;
    orders: string;
    shipments: string;
    documents: string;
    settings: string;
  };
  documentsTitle: string;
  documentsSubtitle: string;
  // Upgrade paths
  canUpgradeToGhanaCompany: boolean;
  canUpgradeToInternationalCompany: boolean;
}

export function getBuyerCapabilities(buyer?: Buyer | null): BuyerCapabilities {
  const isDomestic = buyer
    ? buyer.buyerType === 'domestic' ||
      (buyer.country || '').trim().toLowerCase() === 'ghana'
    : true;
  const isIndividual = buyer?.accountType === 'individual';

  // Tier 1: Ghana Domestic Individual
  if (isDomestic && isIndividual) {
    return {
      tierKey: 'ghana_individual',
      tierLabel: 'Ghana Individual Account',
      tierShortLabel: 'Ghana · Individual',
      tierSummary:
        'Personal buyer account for fresh & frozen produce delivery across Ghana with instant MoMo or bank settlement.',
      market: 'domestic',
      accountType: 'individual',
      isDomestic: true,
      isIndividual: true,
      currency: 'GHS',
      currencyLabel: 'Ghana Cedi (GHS)',
      defaultCartonQty: 2,
      minCartonQty: 1,
      cartonStep: 1,
      maxCartonQty: null,
      canUseSeaFreight: false,
      canUploadPO: false,
      canUseCommercialTerms: false,
      requiresPrepayment: true,
      allowedDocTypes: ['Commercial Invoice', 'Packing List', 'Other Documents'],
      milestones: DOMESTIC_MILESTONES,
      navSectionLabel: 'Shopping',
      navLabels: {
        dashboard: 'Dashboard',
        catalog: 'Produce Catalog',
        orders: 'My Orders',
        shipments: 'Deliveries',
        documents: 'Receipts & Invoices',
        settings: 'Account Settings',
      },
      documentsTitle: 'My Receipts & Invoices',
      documentsSubtitle:
        'Download invoices and delivery receipts for your personal Ghana orders.',
      canUpgradeToGhanaCompany: true,
      canUpgradeToInternationalCompany: false,
    };
  }

  // Tier 2: Ghana Domestic Company
  if (isDomestic && !isIndividual) {
    return {
      tierKey: 'ghana_company',
      tierLabel: 'Ghana Wholesale Company',
      tierShortLabel: 'Ghana · Company',
      tierSummary:
        'Wholesale business account with commercial cold-chain delivery, Purchase Order uploads, and Proforma invoicing in GHS.',
      market: 'domestic',
      accountType: 'company',
      isDomestic: true,
      isIndividual: false,
      currency: 'GHS',
      currencyLabel: 'Ghana Cedi (GHS)',
      defaultCartonQty: 10,
      minCartonQty: 5,
      cartonStep: 5,
      maxCartonQty: null,
      canUseSeaFreight: false,
      canUploadPO: true,
      canUseCommercialTerms: true,
      requiresPrepayment: false,
      allowedDocTypes: [
        'Purchase Order',
        'Proforma Invoice',
        'Commercial Invoice',
        'Packing List',
        'Other Documents',
      ],
      milestones: DOMESTIC_MILESTONES,
      navSectionLabel: 'Wholesale',
      navLabels: {
        dashboard: 'Dashboard',
        catalog: 'Wholesale Catalog',
        orders: 'Purchase Orders',
        shipments: 'Deliveries',
        documents: 'Invoices & POs',
        settings: 'Company Settings',
      },
      documentsTitle: 'Invoices, POs & Delivery Notes',
      documentsSubtitle:
        'Access your company Purchase Orders, Proforma Invoices, Commercial Invoices, and Ghana delivery notes.',
      canUpgradeToGhanaCompany: false,
      canUpgradeToInternationalCompany: true,
    };
  }

  // Tier 3: International Individual
  if (!isDomestic && isIndividual) {
    return {
      tierKey: 'international_individual',
      tierLabel: 'International Individual',
      tierShortLabel: 'International · Individual',
      tierSummary:
        'Personal overseas buyer account for small-lot air express deliveries (up to 20 cartons per order) billed in USD.',
      market: 'international',
      accountType: 'individual',
      isDomestic: false,
      isIndividual: true,
      currency: 'USD',
      currencyLabel: 'US Dollar (USD)',
      defaultCartonQty: 2,
      minCartonQty: 1,
      cartonStep: 1,
      maxCartonQty: 20,
      canUseSeaFreight: false,
      canUploadPO: false,
      canUseCommercialTerms: false,
      requiresPrepayment: true,
      allowedDocTypes: [
        'Commercial Invoice',
        'Packing List',
        'Air Waybill',
        'Other Documents',
      ],
      milestones: AIR_PARCEL_MILESTONES,
      navSectionLabel: 'Shopping',
      navLabels: {
        dashboard: 'Dashboard',
        catalog: 'Produce Catalog',
        orders: 'My Orders',
        shipments: 'Parcel Tracking',
        documents: 'Receipts & Air Docs',
        settings: 'Account Settings',
      },
      documentsTitle: 'Receipts & Air Shipping Documents',
      documentsSubtitle:
        'Download invoices, packing lists, and Air Waybill tracking documents for your overseas orders.',
      canUpgradeToGhanaCompany: false,
      canUpgradeToInternationalCompany: true,
    };
  }

  // Tier 4: Verified International Company (Premium Export KYC Tier)
  return {
    tierKey: 'international_company',
    tierLabel: 'Verified International Company',
    tierShortLabel: 'International · Verified Company',
    tierSummary:
      'Verified B2B export importer with access to 20ft/40ft reefer sea containers, Incoterms 2020, PO/Proforma deposit terms, and full phytosanitary compliance.',
    market: 'international',
    accountType: 'company',
    isDomestic: false,
    isIndividual: false,
    currency: 'USD',
    currencyLabel: 'Export (USD)',
    defaultCartonQty: 100,
    minCartonQty: 20,
    cartonStep: 10,
    maxCartonQty: null,
    canUseSeaFreight: true,
    canUploadPO: true,
    canUseCommercialTerms: true,
    requiresPrepayment: false,
    allowedDocTypes: [
      'Purchase Order',
      'Proforma Invoice',
      'Commercial Invoice',
      'Packing List',
      'Phytosanitary Certificate',
      'Bill of Lading',
      'Air Waybill',
      'Other Documents',
    ],
    milestones: SHIPMENT_MILESTONES,
    navSectionLabel: 'Export Procurement',
    navLabels: {
      dashboard: 'Dashboard',
      catalog: 'Export Catalog',
      orders: 'Consignments',
      shipments: 'Shipments',
      documents: 'Export Document Vault',
      settings: 'Company Settings',
    },
    documentsTitle: 'Export Compliance Document Vault',
    documentsSubtitle:
      'Access official Proforma Invoices, Commercial Invoices, Purchase Orders, Phytosanitary Certificates, Packing Lists, and Bills of Lading.',
    canUpgradeToGhanaCompany: false,
    canUpgradeToInternationalCompany: false,
  };
}

/**
 * Filters active delivery methods to only those eligible for a buyer's market & account tier.
 */
export function filterDeliveryMethodsForBuyer(
  methods: DeliveryMethod[],
  capabilities: BuyerCapabilities
): DeliveryMethod[] {
  return methods.filter((m) => {
    if (!m.isActive) return false;
    if (m.marketType !== capabilities.market) return false;
    const audience = m.eligibleAccountTypes || 'all';
    return audience === 'all' || audience === capabilities.accountType;
  });
}
