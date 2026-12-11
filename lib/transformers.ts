import {
  Product,
  Order,
  Buyer,
  ExportDocument,
  MilestoneIndex,
  OrderStatusLabel,
  PaymentStatus,
  ProductAvailability,
  PackagingType,
  DocumentType,
  MarketType,
  AccountType,
  EligibleAccountTypes,
  CurrencyType,
  DeliveryMethod,
  User,
  UserRole,
  AdminInvitation,
  AdminInvitationStatus,
} from '@/types';

// ==============================================================================
// PRODUCT TRANSFORMERS
// ==============================================================================

export function resolveImageUrl(url?: string): string {
  if (!url || !url.trim()) return '';

  const rawUrl = url.trim();
  const backendOrigin = (process.env.NEXT_PUBLIC_API_URL || '')
    .replace(/\/api\/v1\/?$/, '')
    .replace(/\/$/, '');

  // 1. Relative /static/ upload path
  if (rawUrl.startsWith('/static/')) {
    return backendOrigin ? `${backendOrigin}${rawUrl}` : rawUrl;
  }

  // 2. Localhost URL stored in database during local development
  // e.g. http://localhost:8000/static/uploads/... or http://127.0.0.1:8000/static/uploads/...
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/static\//i.test(rawUrl)) {
    const staticPath = rawUrl.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, '');
    if (backendOrigin) {
      return `${backendOrigin}${staticPath}`;
    }
    return staticPath;
  }

  // 3. Upgrade insecure http:// URLs to https:// on production to prevent Mixed Content blocking
  if (
    rawUrl.startsWith('http://') &&
    !rawUrl.includes('localhost') &&
    !rawUrl.includes('127.0.0.1')
  ) {
    return rawUrl.replace('http://', 'https://');
  }

  return rawUrl;
}

export function transformProduct(raw: any): Product {
  let galleryList: string[] = [];
  if (Array.isArray(raw.gallery)) {
    galleryList = raw.gallery;
  } else if (typeof raw.gallery === 'string') {
    try {
      const parsed = JSON.parse(raw.gallery);
      galleryList = Array.isArray(parsed) ? parsed : [];
    } catch {
      galleryList = raw.gallery ? [raw.gallery] : [];
    }
  }

  const primaryImage = resolveImageUrl(raw.image || raw.imageUrl || raw.image_url);
  const resolvedGallery = galleryList.map((g) => resolveImageUrl(g)).filter(Boolean);

  return {
    id: raw.id || '',
    name: raw.name || '',
    category: raw.category || 'Frozen Produce',
    shortDesc: raw.shortDesc ?? raw.short_desc ?? '',
    fullDesc: raw.fullDesc ?? raw.full_desc ?? '',
    image: primaryImage || raw.image || '',
    gallery: resolvedGallery.length > 0 ? resolvedGallery : (primaryImage ? [primaryImage] : []),
    packaging: raw.packaging || 'Export Cartons (10kg)',
    packagingType: (raw.packagingType ?? raw.packaging_type ?? 'Bulk Cartons') as PackagingType,
    processingType: raw.processingType ?? raw.processing_type ?? 'Peeled & Cut',
    moq: raw.moq || 'Confirmed per Order',
    storage: raw.storage || 'Frozen storage throughout cold-chain handling.',
    shelfLife: raw.shelfLife ?? raw.shelf_life ?? '24 Months at -18°C',
    availability: (raw.availability ?? 'In Stock') as ProductAvailability,
    priceMode: raw.priceMode ?? raw.price_mode ?? 'Request a Quote',
    pricingUnit: (raw.pricingUnit ?? raw.pricing_unit ?? 'kg') as Product['pricingUnit'],
    weightPerCarton: Number(raw.weightPerCarton ?? raw.weight_per_carton ?? 10),
    priceGhs: raw.priceGhs ?? raw.price_ghs ?? null,
    priceUsd: raw.priceUsd ?? raw.price_usd ?? null,
    wholesaleMinCartons: raw.wholesaleMinCartons ?? raw.wholesale_min_cartons ?? null,
    wholesalePriceGhs: raw.wholesalePriceGhs ?? raw.wholesale_price_ghs ?? null,
    wholesalePriceUsd: raw.wholesalePriceUsd ?? raw.wholesale_price_usd ?? null,
    showPricePublic: Boolean(raw.showPricePublic ?? raw.show_price_public ?? false),
    hsCode: raw.hsCode ?? raw.hs_code ?? '',
    publishedBuyer: raw.publishedBuyer ?? raw.published_buyer ?? true,
    publishedPublic: raw.publishedPublic ?? raw.published_public ?? true,
  };
}

export function toBackendProduct(p: Partial<Product>): Record<string, any> {
  const result: Record<string, any> = {};
  if (p.name !== undefined) result.name = p.name;
  if (p.category !== undefined) result.category = p.category;
  if (p.shortDesc !== undefined) result.short_desc = p.shortDesc;
  if (p.fullDesc !== undefined) result.full_desc = p.fullDesc;
  if (p.image !== undefined) result.image = p.image;
  if (p.gallery !== undefined) result.gallery = p.gallery;
  if (p.packaging !== undefined) result.packaging = p.packaging;
  if (p.packagingType !== undefined) result.packaging_type = p.packagingType;
  if (p.processingType !== undefined) result.processing_type = p.processingType;
  if (p.moq !== undefined) result.moq = p.moq;
  if (p.storage !== undefined) result.storage = p.storage;
  if (p.shelfLife !== undefined) result.shelf_life = p.shelfLife;
  if (p.availability !== undefined) result.availability = p.availability;
  if (p.priceMode !== undefined) result.price_mode = p.priceMode;
  if (p.pricingUnit !== undefined) result.pricing_unit = p.pricingUnit;
  if (p.weightPerCarton !== undefined) result.weight_per_carton = p.weightPerCarton;
  if (p.priceGhs !== undefined) result.price_ghs = p.priceGhs;
  if (p.priceUsd !== undefined) result.price_usd = p.priceUsd;
  if (p.wholesaleMinCartons !== undefined) result.wholesale_min_cartons = p.wholesaleMinCartons;
  if (p.wholesalePriceGhs !== undefined) result.wholesale_price_ghs = p.wholesalePriceGhs;
  if (p.wholesalePriceUsd !== undefined) result.wholesale_price_usd = p.wholesalePriceUsd;
  if (p.showPricePublic !== undefined) result.show_price_public = p.showPricePublic;
  if (p.hsCode !== undefined) result.hs_code = p.hsCode;
  if (p.publishedBuyer !== undefined) result.published_buyer = p.publishedBuyer;
  if (p.publishedPublic !== undefined) result.published_public = p.publishedPublic;
  return result;
}

// ==============================================================================
// ORDER TRANSFORMERS
// ==============================================================================

export function transformOrder(raw: any): Order {
  let timelineList = [];
  if (Array.isArray(raw.timeline)) {
    timelineList = raw.timeline;
  } else if (typeof raw.timeline === 'string') {
    try {
      timelineList = JSON.parse(raw.timeline);
    } catch {
      timelineList = [];
    }
  }

  const rawLineItems = Array.isArray(raw.line_items)
    ? raw.line_items
    : Array.isArray(raw.lineItems)
    ? raw.lineItems
    : [];
  const lineItems = rawLineItems.map((item: any) => ({
    productId: item.productId ?? item.product_id ?? '',
    productName: item.productName ?? item.product_name ?? '',
    hsCode: item.hsCode ?? item.hs_code ?? '',
    packaging: item.packaging ?? 'Export Cartons',
    cartons: Number(item.cartons ?? 0),
    pricingUnit: item.pricingUnit ?? item.pricing_unit ?? 'kg',
    unitsPerCarton: Number(item.unitsPerCarton ?? item.units_per_carton ?? 1),
    totalUnits: Number(item.totalUnits ?? item.total_units ?? 0),
    currency: (item.currency ?? raw.currency ?? 'USD') as CurrencyType,
    unitPrice: item.unitPrice ?? item.unit_price ?? null,
    pricePerCarton: item.pricePerCarton ?? item.price_per_carton ?? null,
    lineTotal: item.lineTotal ?? item.line_total ?? null,
    tierApplied: item.tierApplied ?? item.tier_applied ?? 'quote',
  }));

  const rawLogistics = raw.logistics || {};

  return {
    id: raw.id || '',
    buyerId: raw.buyerId ?? raw.buyer_id ?? '',
    isGuest: Boolean(raw.isGuest ?? raw.is_guest ?? false),
    guestEmail: raw.guestEmail ?? raw.guest_email ?? '',
    trackingCode: raw.trackingCode ?? raw.tracking_code ?? '',
    buyerCompany: raw.buyerCompany ?? raw.buyer_company ?? '',
    buyerPoNumber: raw.buyerPoNumber ?? raw.buyer_po_number ?? '',
    buyerAccountType: (raw.buyerAccountType ?? raw.buyer_account_type ?? undefined) as AccountType | undefined,
    contactName: raw.contactName ?? raw.contact_name ?? '',
    contactPhone: raw.contactPhone ?? raw.contact_phone ?? '',
    shippingAddress: raw.shippingAddress ?? raw.shipping_address ?? '',
    product: raw.product || '',
    quantity: raw.quantity || '',
    orderDate: raw.orderDate ?? raw.order_date ?? '',
    destination: raw.destination || '',
    country: raw.country || '',
    incoterm: raw.incoterm || raw.deliveryMethod || raw.delivery_method || '',
    marketType: (raw.marketType ?? raw.market_type ?? 'international') as MarketType,
    currency: (raw.currency ?? 'USD') as CurrencyType,
    region: raw.region ?? '',
    city: raw.city ?? '',
    digitalAddress: raw.digitalAddress ?? raw.digital_address ?? '',
    deliveryMethod: raw.deliveryMethod ?? raw.delivery_method ?? '',
    statusLabel: (raw.statusLabel ?? raw.status_label ?? 'Pending Confirmation') as OrderStatusLabel,
    milestoneIndex: (raw.milestoneIndex ?? raw.milestone_index ?? 0) as MilestoneIndex,
    paymentStatus: (raw.paymentStatus ?? raw.payment_status ?? 'Unpaid') as PaymentStatus,
    orderTotal: raw.orderTotal ?? raw.order_total ?? 'Quote on Proforma',
    amountPaid: raw.amountPaid ?? raw.amount_paid ?? '—',
    balance: raw.balance ?? '100% Outstanding',
    subtotalAmount: raw.subtotalAmount ?? raw.subtotal_amount ?? null,
    totalAmount: raw.totalAmount ?? raw.total_amount ?? null,
    paidAmount: Number(raw.paidAmount ?? raw.paid_amount ?? 0),
    balanceAmount: raw.balanceAmount ?? raw.balance_amount ?? null,
    paymentRef: raw.paymentRef ?? raw.payment_ref ?? '',
    paymentDate: raw.paymentDate ?? raw.payment_date ?? '',
    paymentProofPath: raw.paymentProofPath ?? raw.payment_proof_path ?? '',
    paymentProofFilename: raw.paymentProofFilename ?? raw.payment_proof_filename ?? '',
    hasPaymentProof: Boolean(
      raw.hasPaymentProof ?? raw.has_payment_proof ?? (raw.payment_proof_path || raw.paymentProofPath)
    ),
    paymentMethodUsed: raw.paymentMethodUsed ?? raw.payment_method_used ?? '',
    lineItems,
    logistics: {
      carrier: rawLogistics.carrier ?? raw.carrier ?? '',
      containerNo: rawLogistics.containerNo ?? rawLogistics.container_no ?? raw.container_no ?? '',
      trackingRef: rawLogistics.trackingRef ?? rawLogistics.tracking_ref ?? raw.tracking_ref ?? '',
      dispatchDate: rawLogistics.dispatchDate ?? rawLogistics.dispatch_date ?? raw.dispatch_date ?? '',
      eta: rawLogistics.eta ?? raw.eta ?? '',
    },
    timeline: timelineList,
  };
}

export function toBackendOrder(data: {
  buyerId: string;
  product: string;
  quantity: string;
  items?: Array<{ productId: string; cartons: number }>;
  destination?: string;
  country?: string;
  incoterm?: string;
  shippingNotes?: string;
  contactPhone?: string;
  shippingAddress?: string;
  marketType?: MarketType;
  currency?: CurrencyType;
  region?: string;
  city?: string;
  digitalAddress?: string;
  deliveryMethod?: string;
  paymentMethodUsed?: string;
  buyerPoNumber?: string;
}): Record<string, any> {
  return {
    buyer_id: data.buyerId,
    product: data.product,
    quantity: data.quantity,
    items: data.items
      ? data.items.map((i) => ({ product_id: i.productId, cartons: i.cartons }))
      : undefined,
    destination: data.destination,
    country: data.country,
    incoterm: data.incoterm,
    shipping_notes: data.shippingNotes,
    contact_phone: data.contactPhone,
    shipping_address: data.shippingAddress,
    market_type: data.marketType,
    currency: data.currency,
    region: data.region,
    city: data.city,
    digital_address: data.digitalAddress,
    delivery_method: data.deliveryMethod,
    payment_method_used: data.paymentMethodUsed,
    buyer_po_number: data.buyerPoNumber,
  };
}

// ==============================================================================
// BUYER TRANSFORMERS
// ==============================================================================

export function transformBuyer(raw: any): Buyer {
  return {
    id: raw.id || '',
    company: raw.company || '',
    contact: raw.contact || '',
    email: raw.email || '',
    phone: raw.phone || '',
    country: raw.country || '',
    port: raw.port || '',
    website: raw.website || '',
    buyerType: (raw.buyerType ?? raw.buyer_type ?? 'international') as MarketType,
    accountType: (raw.accountType ?? raw.account_type ?? 'company') as AccountType,
    region: raw.region ?? '',
    city: raw.city ?? '',
    digitalAddress: raw.digitalAddress ?? raw.digital_address ?? '',
    taxId: raw.taxId ?? raw.tax_id ?? '',
    businessRegNo: raw.businessRegNo ?? raw.business_reg_no ?? '',
    eoriNumber: raw.eoriNumber ?? raw.eori_number ?? '',
    notifyPartyName: raw.notifyPartyName ?? raw.notify_party_name ?? '',
    notifyPartyEmail: raw.notifyPartyEmail ?? raw.notify_party_email ?? '',
    notifyPartyPhone: raw.notifyPartyPhone ?? raw.notify_party_phone ?? '',
    deliveryBranches: Array.isArray(raw.deliveryBranches ?? raw.delivery_branches)
      ? (raw.deliveryBranches ?? raw.delivery_branches).map((b: any) => ({
          id: String(b.id || ''),
          label: String(b.label || ''),
          region: String(b.region || ''),
          city: String(b.city || ''),
          digitalAddress: String(b.digitalAddress ?? b.digital_address ?? ''),
          contactName: String(b.contactName ?? b.contact_name ?? ''),
          contactPhone: String(b.contactPhone ?? b.contact_phone ?? ''),
          isDefault: Boolean(b.isDefault ?? b.is_default ?? false),
        }))
      : [],
    status: raw.status || 'Pending Admin Approval',
    registeredDate: raw.registeredDate ?? raw.registered_date ?? '',
    internalNotes: raw.internalNotes ?? raw.internal_notes ?? '',
    pendingUpgradeType: raw.pendingUpgradeType ?? raw.pending_upgrade_type ?? null,
    pendingUpgradeCompany: raw.pendingUpgradeCompany ?? raw.pending_upgrade_company ?? null,
    pendingUpgradeCountry: raw.pendingUpgradeCountry ?? raw.pending_upgrade_country ?? null,
    pendingUpgradePort: raw.pendingUpgradePort ?? raw.pending_upgrade_port ?? null,
    pendingUpgradeWebsite: raw.pendingUpgradeWebsite ?? raw.pending_upgrade_website ?? null,
    emailVerified:
      raw.emailVerified !== undefined
        ? raw.emailVerified
        : raw.email_verified !== undefined
        ? raw.email_verified
        : null,
  };
}

export function toBackendBuyerProfile(data: Partial<Buyer>): Record<string, any> {
  const payload: Record<string, any> = {};
  if (data.company !== undefined) payload.company = data.company;
  if (data.contact !== undefined) payload.contact = data.contact;
  if (data.buyerType !== undefined) payload.buyer_type = data.buyerType;
  if (data.accountType !== undefined) payload.account_type = data.accountType;
  if (data.phone !== undefined) payload.phone = data.phone;
  if (data.country !== undefined) payload.country = data.country;
  if (data.port !== undefined) payload.port = data.port;
  if (data.website !== undefined) payload.website = data.website;
  if (data.region !== undefined) payload.region = data.region;
  if (data.city !== undefined) payload.city = data.city;
  if (data.digitalAddress !== undefined) payload.digital_address = data.digitalAddress;
  if (data.taxId !== undefined) payload.tax_id = data.taxId;
  if (data.businessRegNo !== undefined) payload.business_reg_no = data.businessRegNo;
  if (data.eoriNumber !== undefined) payload.eori_number = data.eoriNumber;
  if (data.notifyPartyName !== undefined) payload.notify_party_name = data.notifyPartyName;
  if (data.notifyPartyEmail !== undefined) payload.notify_party_email = data.notifyPartyEmail;
  if (data.notifyPartyPhone !== undefined) payload.notify_party_phone = data.notifyPartyPhone;
  if (data.deliveryBranches !== undefined) {
    payload.delivery_branches = data.deliveryBranches.map((b) => ({
      id: b.id,
      label: b.label,
      region: b.region || '',
      city: b.city || '',
      digital_address: b.digitalAddress || '',
      contact_name: b.contactName || '',
      contact_phone: b.contactPhone || '',
      is_default: Boolean(b.isDefault),
    }));
  }
  return payload;
}

// ==============================================================================
// DOCUMENT TRANSFORMERS
// ==============================================================================

export function transformDocument(raw: any): ExportDocument {
  const storagePath = raw.storagePath ?? raw.storage_path ?? '';
  return {
    id: raw.id || '',
    name: raw.name || '',
    type: (raw.type || 'Other Documents') as DocumentType,
    orderId: raw.orderId ?? raw.order_id ?? '',
    buyerId: raw.buyerId ?? raw.buyer_id ?? '',
    date: raw.date || '',
    size: raw.size || '0 KB',
    storagePath,
    hasFile: Boolean(raw.hasFile ?? raw.has_file ?? storagePath),
    uploadedByRole: (raw.uploadedByRole ?? raw.uploaded_by_role ?? 'admin') as UserRole,
    issuer: raw.issuer || 'NYULI Foods Operations',
    certificateNo: raw.certificateNo ?? raw.certificate_no ?? undefined,
    status: raw.status || 'Verified',
  };
}

export function toBackendDocument(data: {
  name: string;
  type: string;
  orderId?: string;
  buyerId?: string;
  size?: string;
  storagePath?: string;
}): Record<string, any> {
  return {
    name: data.name,
    type: data.type,
    order_id: data.orderId,
    buyer_id: data.buyerId,
    size: data.size,
    storage_path: data.storagePath,
  };
}

// ==============================================================================
// DELIVERY METHODS TRANSFORMERS
// ==============================================================================

export function transformDeliveryMethod(raw: any): DeliveryMethod {
  return {
    id: raw.id || '',
    marketType: (raw.marketType ?? raw.market_type ?? 'domestic') as MarketType,
    eligibleAccountTypes: (raw.eligibleAccountTypes ??
      raw.eligible_account_types ??
      'all') as EligibleAccountTypes,
    name: raw.name || '',
    description: raw.description ?? '',
    estimatedWindow: raw.estimatedWindow ?? raw.estimated_window ?? '',
    feeStructure: raw.feeStructure ?? raw.fee_structure ?? '',
    isActive: raw.isActive ?? raw.is_active ?? true,
  };
}

export function toBackendDeliveryMethod(d: Partial<DeliveryMethod>): Record<string, any> {
  const result: Record<string, any> = {};
  if (d.marketType !== undefined) result.market_type = d.marketType;
  if (d.eligibleAccountTypes !== undefined) {
    result.eligible_account_types = d.eligibleAccountTypes;
  }
  if (d.name !== undefined) result.name = d.name;
  if (d.description !== undefined) result.description = d.description;
  if (d.estimatedWindow !== undefined) result.estimated_window = d.estimatedWindow;
  if (d.feeStructure !== undefined) result.fee_structure = d.feeStructure;
  if (d.isActive !== undefined) result.is_active = d.isActive;
  return result;
}

// ==============================================================================
// ADMIN USER TRANSFORMERS
// ==============================================================================

export function transformAdminUser(raw: any): User {
  const name = raw.name || '';
  const initials = name
    ? name
        .split(' ')
        .filter(Boolean)
        .map((n: string) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'AD';

  return {
    id: raw.id || '',
    role: (raw.role || 'admin') as UserRole,
    name: name,
    email: raw.email || '',
    company: raw.company || 'NYULI Foods',
    initials: initials,
    buyerId: raw.buyer_id || raw.buyerId || undefined,
    isActive: raw.is_active ?? raw.isActive ?? true,
    emailVerified: raw.email_verified ?? raw.emailVerified ?? undefined,
    createdAt: raw.created_at ?? raw.createdAt ?? '',
  };
}

export function transformAdminInvitation(raw: any): AdminInvitation {
  return {
    id: raw.id || '',
    email: raw.email || '',
    name: raw.name || '',
    roleTitle: raw.role_title ?? raw.roleTitle ?? '',
    status: (raw.status || 'pending') as AdminInvitationStatus,
    invitedByName: raw.invited_by_name ?? raw.invitedByName ?? 'NYULI Operations',
    expiresAt: raw.expires_at ?? raw.expiresAt ?? '',
    acceptedAt: raw.accepted_at ?? raw.acceptedAt ?? null,
    createdAt: raw.created_at ?? raw.createdAt ?? '',
    emailSent: raw.email_sent ?? raw.emailSent ?? null,
    emailError: raw.email_error ?? raw.emailError ?? null,
  };
}
