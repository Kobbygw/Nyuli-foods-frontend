import {
  AccountType,
  Buyer,
  CurrencyType,
  DeliveryMethod,
  DocumentType,
  MarketType,
  Order,
} from '@/types';
import {
  AIR_PARCEL_MILESTONES,
  DOMESTIC_INDIVIDUAL_MILESTONES,
  DOMESTIC_MILESTONES,
  DOMESTIC_PICKUP_MILESTONES,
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
  canAccessWholesalePricing: boolean;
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
        'Personal buyer account for fresh & frozen produce delivery across Ghana (up to 20 cartons per order) with instant MoMo or bank settlement.',
      market: 'domestic',
      accountType: 'individual',
      isDomestic: true,
      isIndividual: true,
      currency: 'GHS',
      currencyLabel: 'Ghana Cedi (GHS)',
      defaultCartonQty: 2,
      minCartonQty: 1,
      cartonStep: 1,
      maxCartonQty: 20,
      canAccessWholesalePricing: false,
      canUseSeaFreight: false,
      canUploadPO: false,
      canUseCommercialTerms: false,
      requiresPrepayment: true,
      allowedDocTypes: ['Commercial Invoice', 'Packing List', 'Other Documents'],
      milestones: DOMESTIC_INDIVIDUAL_MILESTONES,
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
      canAccessWholesalePricing: true,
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
      canAccessWholesalePricing: false,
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
    canAccessWholesalePricing: true,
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

export type FulfillmentMode = 'domestic_road' | 'air_parcel' | 'ocean_export';

export interface OrderFulfillmentProfile {
  tierKey: BuyerTierKey;
  tierLabel: string;
  shortBadge: string;
  fulfillmentMode: FulfillmentMode;
  market: MarketType;
  accountType: AccountType;
  isDomestic: boolean;
  isIndividual: boolean;
  isAirParcel: boolean;
  isDepotPickup: boolean;
  currency: CurrencyType;
  milestones: readonly string[];
  stepperTitle: string;
  stepperBadge: string;
  logisticsCardTitle: string;
  logisticsBadge: string;
  carrierLabel: string;
  carrierPlaceholder: string;
  unitIdLabel: string;
  unitIdPlaceholder: string;
  unitIdPendingText: string;
  trackingRefLabel: string;
  trackingRefPlaceholder: string;
  destinationLabel: string;
  dispatchLabel: string;
  etaLabel: string;
  locationPlaceholder: string;
  notePlaceholder: string;
  documentsTitle: string;
  allowedDocTypes: DocumentType[];
  defaultDocType: DocumentType;
  emptyDocsHint: string;
  allowProformaPdf: boolean;
  invoicePdfLabel: string;
  requiresExportComplianceDocs: boolean;
  requiresAirWaybillOnDispatch: boolean;
}

/**
 * Resolves the complete 4-tier fulfillment, milestone, logistics, and document profile
 * for any Order (works identically in Admin Operations and Buyer Tracking).
 */
export function resolveOrderFulfillment(
  order?: Order | null,
  buyer?: Buyer | null
): OrderFulfillmentProfile {
  const isDomestic = order
    ? order.marketType === 'domestic' ||
      (order.country || '').trim().toLowerCase() === 'ghana'
    : buyer
    ? buyer.buyerType === 'domestic' ||
      (buyer.country || '').trim().toLowerCase() === 'ghana'
    : true;

  const accountType: AccountType =
    buyer?.accountType ||
    order?.buyerAccountType ||
    (order &&
    !isDomestic &&
    (order.deliveryMethod || '').toLowerCase().includes('air') &&
    !(order.deliveryMethod || '').toLowerCase().includes('sea')
      ? 'individual'
      : 'company');

  const isIndividual = accountType === 'individual';
  const isDepotPickup =
    isDomestic &&
    /pickup|depot|collect/i.test(
      `${order?.deliveryMethod || ''} ${order?.incoterm || ''}`
    );
  const syntheticBuyer: Buyer = buyer || {
    id: order?.buyerId || '',
    company: order?.buyerCompany || '',
    contact: order?.contactName || '',
    email: '',
    phone: '',
    country: order?.country || (isDomestic ? 'Ghana' : 'International'),
    port: order?.destination || '',
    website: '',
    buyerType: isDomestic ? 'domestic' : 'international',
    accountType,
    status: 'Active',
    registeredDate: order?.orderDate || '',
    internalNotes: '',
  };

  const caps = getBuyerCapabilities(syntheticBuyer);

  // Tier 1: Ghana Individual (Domestic Road or Cold-Store Depot Pickup — Personal)
  if (isDomestic && isIndividual) {
    return {
      tierKey: 'ghana_individual',
      tierLabel: caps.tierLabel,
      shortBadge: isDepotPickup ? 'GH · Pickup' : 'GH · Individual',
      fulfillmentMode: 'domestic_road',
      market: 'domestic',
      accountType: 'individual',
      isDomestic: true,
      isIndividual: true,
      isAirParcel: false,
      isDepotPickup,
      currency: 'GHS',
      milestones: isDepotPickup ? DOMESTIC_PICKUP_MILESTONES : DOMESTIC_INDIVIDUAL_MILESTONES,
      stepperTitle: isDepotPickup ? 'Depot Pickup Progress' : 'Cold-Chain Delivery Progress',
      stepperBadge: isDepotPickup ? 'Ghana · Depot Pickup' : 'Ghana · Individual',
      logisticsCardTitle: isDepotPickup ? 'Cold-Store Depot Pickup' : 'Cold-Chain Delivery',
      logisticsBadge: isDepotPickup ? 'Depot Pickup' : 'Domestic Delivery',
      carrierLabel: isDepotPickup ? 'Pickup Depot / Cold Hub' : 'Cold-Chain Fleet / Courier',
      carrierPlaceholder: isDepotPickup
        ? 'e.g. Kumasi Head Office Cold-Store Depot'
        : 'e.g. NYULI Cold Fleet Van',
      unitIdLabel: isDepotPickup ? 'Pickup Release Code' : 'Vehicle Plate / Dispatch Unit',
      unitIdPlaceholder: isDepotPickup
        ? 'e.g. Cold-room pickup authorization code'
        : 'e.g. Vehicle registration number',
      unitIdPendingText: isDepotPickup ? 'Issued when ready for pickup' : 'Assigned at dispatch',
      trackingRefLabel: isDepotPickup ? 'Collection Receipt Ref' : 'Delivery Waybill Ref',
      trackingRefPlaceholder: isDepotPickup
        ? 'e.g. Depot release receipt reference'
        : 'e.g. Road waybill number',
      destinationLabel: isDepotPickup ? 'Pickup Location' : 'Delivery Location',
      dispatchLabel: isDepotPickup ? 'Ready Date' : 'Dispatch Date',
      etaLabel: isDepotPickup ? 'Scheduled Pickup' : 'Expected Delivery',
      locationPlaceholder: 'e.g. NYULI Packhouse, Kumasi',
      notePlaceholder: isDepotPickup
        ? 'e.g. Order packed and staged in cold room; ready for customer collection at Kumasi depot.'
        : 'e.g. Order packed at cold store and scheduled for refrigerated van delivery.',
      documentsTitle: 'Receipts & Invoices',
      allowedDocTypes: caps.allowedDocTypes,
      defaultDocType: 'Commercial Invoice',
      emptyDocsHint:
        'No uploaded receipts or delivery notes yet. You can download your system-generated Invoice or Packing List PDF above.',
      allowProformaPdf: false,
      invoicePdfLabel: 'Receipt / Invoice PDF',
      requiresExportComplianceDocs: false,
      requiresAirWaybillOnDispatch: false,
    };
  }

  // Tier 2: Ghana Wholesale Company (Domestic Road or Depot Pickup — B2B)
  if (isDomestic && !isIndividual) {
    return {
      tierKey: 'ghana_company',
      tierLabel: caps.tierLabel,
      shortBadge: isDepotPickup ? 'GH · B2B Pickup' : 'GH · Wholesale',
      fulfillmentMode: 'domestic_road',
      market: 'domestic',
      accountType: 'company',
      isDomestic: true,
      isIndividual: false,
      isAirParcel: false,
      isDepotPickup,
      currency: 'GHS',
      milestones: isDepotPickup ? DOMESTIC_PICKUP_MILESTONES : DOMESTIC_MILESTONES,
      stepperTitle: isDepotPickup
        ? 'Wholesale Depot Pickup Progress'
        : 'Wholesale Cold-Chain Road Progress',
      stepperBadge: isDepotPickup ? 'Ghana · B2B Pickup' : 'Ghana · Wholesale',
      logisticsCardTitle: isDepotPickup
        ? 'Wholesale Cold-Store Depot Pickup'
        : 'Wholesale Road Cold-Chain Logistics',
      logisticsBadge: isDepotPickup ? 'B2B Depot Pickup' : 'Domestic B2B',
      carrierLabel: isDepotPickup ? 'Pickup Depot / Cold Hub' : 'Cold-Chain Carrier / Fleet',
      carrierPlaceholder: isDepotPickup
        ? 'e.g. Kumasi Head Office Cold-Store Depot'
        : 'e.g. NYULI Refrigerated Fleet',
      unitIdLabel: isDepotPickup ? 'Pickup Release Code' : 'Vehicle Plate / Van Reg',
      unitIdPlaceholder: isDepotPickup
        ? 'e.g. Wholesale depot release authorization'
        : 'e.g. Vehicle registration number',
      unitIdPendingText: isDepotPickup ? 'Issued when staged for pickup' : 'Assigned at dispatch',
      trackingRefLabel: isDepotPickup ? 'Collection Waybill Ref' : 'Delivery Waybill Ref',
      trackingRefPlaceholder: isDepotPickup
        ? 'e.g. Depot collection waybill reference'
        : 'e.g. Wholesale waybill reference',
      destinationLabel: isDepotPickup ? 'Pickup Depot' : 'Delivery Destination',
      dispatchLabel: isDepotPickup ? 'Ready Date' : 'Dispatch Date',
      etaLabel: isDepotPickup ? 'Scheduled Pickup' : 'Expected Delivery',
      locationPlaceholder: 'e.g. NYULI Packhouse, Kumasi',
      notePlaceholder: isDepotPickup
        ? 'e.g. Wholesale cartons staged in cold room and cleared for company truck collection.'
        : 'e.g. Wholesale cartons staged in cold room and loaded for intercity dispatch.',
      documentsTitle: 'Commercial Invoices, POs & Delivery Notes',
      allowedDocTypes: caps.allowedDocTypes,
      defaultDocType: 'Proforma Invoice',
      emptyDocsHint:
        'No uploaded Purchase Orders or delivery notes yet. You can download your Proforma, Commercial Invoice, or Packing List PDF above.',
      allowProformaPdf: true,
      invoicePdfLabel: 'Invoice PDF',
      requiresExportComplianceDocs: false,
      requiresAirWaybillOnDispatch: false,
    };
  }

  // Tier 3: International Individual (Air Express Parcel — Personal)
  if (!isDomestic && isIndividual) {
    return {
      tierKey: 'international_individual',
      tierLabel: caps.tierLabel,
      shortBadge: 'Intl · Air Parcel',
      fulfillmentMode: 'air_parcel',
      market: 'international',
      accountType: 'individual',
      isDomestic: false,
      isIndividual: true,
      isAirParcel: true,
      isDepotPickup: false,
      currency: 'USD',
      milestones: AIR_PARCEL_MILESTONES,
      stepperTitle: 'International Air Parcel Progress',
      stepperBadge: 'Air Express · Individual',
      logisticsCardTitle: 'Air Express Parcel Logistics',
      logisticsBadge: 'Air Express',
      carrierLabel: 'Air Express Courier / Airline',
      carrierPlaceholder: 'e.g. DHL Express / Air Cargo Carrier',
      unitIdLabel: 'Air Waybill (AWB) Number',
      unitIdPlaceholder: 'e.g. Air Waybill number',
      unitIdPendingText: 'Assigned at air clearance',
      trackingRefLabel: 'Courier Tracking Number',
      trackingRefPlaceholder: 'e.g. Courier parcel tracking ID',
      destinationLabel: 'Delivery Address',
      dispatchLabel: 'Air Dispatch Date',
      etaLabel: 'Estimated Delivery',
      locationPlaceholder: 'e.g. Kotoka International Airport, Accra',
      notePlaceholder: 'e.g. Cold-packed air parcel cleared export inspection and handed over to air courier.',
      documentsTitle: 'Air Shipping Documents & Receipts',
      allowedDocTypes: caps.allowedDocTypes,
      defaultDocType: 'Air Waybill',
      emptyDocsHint:
        'No uploaded air shipping receipts yet. Your Air Waybill will appear here once dispatched, and your Invoice & Packing List PDFs are available above.',
      allowProformaPdf: false,
      invoicePdfLabel: 'Invoice / Receipt PDF',
      requiresExportComplianceDocs: false,
      requiresAirWaybillOnDispatch: true,
    };
  }

  // Tier 4: Verified International Company (Commercial Export / Ocean Reefer / Air Cargo)
  return {
    tierKey: 'international_company',
    tierLabel: caps.tierLabel,
    shortBadge: 'Intl · Export',
    fulfillmentMode: 'ocean_export',
    market: 'international',
    accountType: 'company',
    isDomestic: false,
    isIndividual: false,
    isAirParcel: false,
    isDepotPickup: false,
    currency: 'USD',
    milestones: SHIPMENT_MILESTONES,
    stepperTitle: 'Export Consignment & Freight Progress',
    stepperBadge: 'Commercial Export',
    logisticsCardTitle: 'Export Freight & Carrier Logistics',
    logisticsBadge: 'Commercial Export',
    carrierLabel: 'Shipping Line / Freight Carrier',
    carrierPlaceholder: 'e.g. Assigned shipping line or freight forwarder',
    unitIdLabel: 'Container / Reefer Number',
    unitIdPlaceholder: 'e.g. Container / AWB number',
    unitIdPendingText: 'Pending container allocation',
    trackingRefLabel: 'Booking / Tracking Reference',
    trackingRefPlaceholder: 'e.g. Bill of Lading or booking reference',
    destinationLabel: 'Destination Port',
    dispatchLabel: 'Port Dispatch Date',
    etaLabel: 'Estimated Port Arrival (ETA)',
    locationPlaceholder: 'e.g. Port of Tema, Ghana',
    notePlaceholder: 'e.g. PPRSD phytosanitary clearance completed and reefer unit transferred to terminal.',
    documentsTitle: 'Export Compliance Documents',
    allowedDocTypes: caps.allowedDocTypes,
    defaultDocType: 'Phytosanitary Certificate',
    emptyDocsHint:
      'No export certificates uploaded yet. Phytosanitary certificates, Packing Lists, and Bills of Lading will appear here as issued.',
    allowProformaPdf: true,
    invoicePdfLabel: 'Commercial Invoice PDF',
    requiresExportComplianceDocs: true,
    requiresAirWaybillOnDispatch: false,
  };
}
