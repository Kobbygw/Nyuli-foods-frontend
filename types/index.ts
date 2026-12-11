export type UserRole = 'buyer' | 'admin';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  company: string;
  initials: string;
  buyerId?: string;
  isActive?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
}

export type MilestoneIndex = 0 | 1 | 2 | 3 | 4 | 5;

export type MarketType = 'domestic' | 'international';
export type AccountType = 'individual' | 'company';
export type EligibleAccountTypes = 'all' | 'individual' | 'company';
export type CurrencyType = 'GHS' | 'USD';

export interface TimelineEvent {
  date: string;
  time: string;
  status: string;
  location?: string;
  note: string;
}

export interface LogisticsDetails {
  carrier: string;
  containerNo: string;
  trackingRef: string;
  dispatchDate: string;
  eta: string;
}

export type PaymentStatus =
  | 'Unpaid'
  | 'Proof Submitted'
  | 'Deposit Paid'
  | 'Paid in Full';

export type PricingUnit = 'kg' | 'lb' | 'carton' | 'bag';

export interface OrderLineItem {
  productId: string;
  productName: string;
  hsCode?: string;
  packaging: string;
  cartons: number;
  pricingUnit: PricingUnit;
  unitsPerCarton: number;
  totalUnits: number;
  currency: CurrencyType;
  unitPrice: number | null;
  pricePerCarton: number | null;
  lineTotal: number | null;
  tierApplied: 'standard' | 'wholesale' | 'quote';
}

export interface OrderMessage {
  id: string;
  orderId: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface TelemetryHistoryEntry {
  timestamp: string;
  reefer_temp: string;
  status: string;
  route: string;
  vessel: string;
  carrier: string;
}

export interface TelemetryRecord {
  id: string;
  order_id?: string | null;
  carrier: string;
  vessel: string;
  route: string;
  cargo: string;
  reefer_temp: string;
  eta: string;
  status: string;
  status_color: string;
  timestamp: string;
  history?: TelemetryHistoryEntry[];
}

export type OrderStatusLabel =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled';

export interface Order {
  id: string;
  buyerId: string;
  isGuest?: boolean;
  guestEmail?: string;
  trackingCode?: string;
  buyerCompany: string;
  buyerPoNumber?: string;
  buyerAccountType?: AccountType;
  contactName: string;
  contactPhone?: string;
  shippingAddress?: string;
  product: string;
  quantity: string;
  orderDate: string;
  destination: string;
  country: string;
  incoterm?: string;
  marketType?: MarketType;
  currency?: CurrencyType;
  region?: string;
  city?: string;
  digitalAddress?: string;
  deliveryMethod?: string;
  statusLabel: OrderStatusLabel;
  milestoneIndex: MilestoneIndex;
  paymentStatus: PaymentStatus;
  orderTotal: string;
  amountPaid: string;
  balance: string;
  subtotalAmount?: number | null;
  totalAmount?: number | null;
  paidAmount?: number;
  balanceAmount?: number | null;
  paymentRef: string;
  paymentDate: string;
  paymentProofPath?: string;
  paymentProofFilename?: string;
  hasPaymentProof?: boolean;
  paymentMethodUsed?: string;
  lineItems?: OrderLineItem[];
  logistics: LogisticsDetails;
  timeline: TimelineEvent[];
}

export interface PublicTelemetrySummary {
  id: string;
  carrier: string;
  vessel: string;
  route: string;
  reeferTemp: string;
  eta: string;
  status: string;
  timestamp: string;
}

export interface PublicTrackedOrder {
  orderId: string;
  trackingCode: string;
  isGuest: boolean;
  statusLabel: OrderStatusLabel;
  milestoneIndex: MilestoneIndex;
  marketType: MarketType;
  currency: CurrencyType;
  orderDate: string;
  buyerAccountType: AccountType;
  contactName: string;
  buyerCompany: string;
  maskedEmail: string;
  maskedPhone: string;
  destination: string;
  region: string;
  city: string;
  country: string;
  deliveryMethod: string;
  incoterm: string;
  paymentStatus: PaymentStatus;
  orderTotal: string;
  amountPaid: string;
  balance: string;
  subtotalAmount?: number | null;
  totalAmount?: number | null;
  paidAmount: number;
  balanceAmount?: number | null;
  paymentRef: string;
  paymentDate: string;
  paymentMethodUsed: string;
  lineItems: OrderLineItem[];
  logistics: LogisticsDetails;
  timeline: TimelineEvent[];
  telemetry: PublicTelemetrySummary[];
  paystackEligible: boolean;
}

export interface GuestCheckoutPayload {
  contact_name: string;
  email: string;
  phone: string;
  company?: string;
  market_type: MarketType;
  country?: string;
  region?: string;
  city?: string;
  digital_address?: string;
  shipping_address?: string;
  destination?: string;
  delivery_method?: string;
  shipping_notes?: string;
  items: Array<{ product_id: string; cartons: number }>;
  website_hp?: string;
}

export interface GuestCheckoutResult {
  orderId: string;
  trackingCode: string;
  currency: CurrencyType;
  orderTotal: string;
  totalAmount?: number | null;
  paymentStatus: PaymentStatus;
  paystackEligible: boolean;
  order: PublicTrackedOrder;
}

export type ProductAvailability = 'In Stock' | 'Seasonal' | 'Out of Stock';

export type PackagingType =
  | 'Bulk Cartons'
  | 'Vacuum Packs'
  | 'Retail Pouches'
  | 'Food Service Bags'
  | 'Custom Packaging';

export interface Product {
  id: string;
  name: string;
  category: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  gallery: string[];
  packaging: string;
  packagingType: PackagingType;
  processingType: string;
  moq: string;
  storage: string;
  shelfLife: string;
  availability: ProductAvailability;
  priceMode: string;
  pricingUnit?: PricingUnit;
  weightPerCarton?: number;
  priceGhs?: number | null;
  priceUsd?: number | null;
  wholesaleMinCartons?: number | null;
  wholesalePriceGhs?: number | null;
  wholesalePriceUsd?: number | null;
  showPricePublic?: boolean;
  hsCode?: string;
  publishedBuyer: boolean;
  publishedPublic: boolean;
}

export type BuyerStatus =
  | 'Active'
  | 'Pending Admin Approval'
  | 'Suspended'
  | 'Rejected';

export interface DeliveryBranch {
  id: string;
  label: string;
  region: string;
  city: string;
  digitalAddress: string;
  contactName: string;
  contactPhone: string;
  isDefault: boolean;
}

export interface Buyer {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  country: string;
  port: string;
  website: string;
  buyerType?: MarketType;
  accountType?: AccountType;
  region?: string;
  city?: string;
  digitalAddress?: string;
  taxId?: string;
  businessRegNo?: string;
  eoriNumber?: string;
  notifyPartyName?: string;
  notifyPartyEmail?: string;
  notifyPartyPhone?: string;
  deliveryBranches?: DeliveryBranch[];
  status: BuyerStatus;
  registeredDate: string;
  internalNotes: string;
  pendingUpgradeType?: string | null;
  pendingUpgradeCompany?: string | null;
  pendingUpgradeCountry?: string | null;
  pendingUpgradePort?: string | null;
  pendingUpgradeWebsite?: string | null;
  emailVerified?: boolean | null;
}

export type DocumentType =
  | 'Purchase Order'
  | 'Proforma Invoice'
  | 'Commercial Invoice'
  | 'Packing List'
  | 'Phytosanitary Certificate'
  | 'Bill of Lading'
  | 'Air Waybill'
  | 'Other Documents';

export interface ExportDocument {
  id: string;
  name: string;
  type: DocumentType;
  orderId: string;
  buyerId: string;
  date: string;
  size?: string;
  storagePath?: string;
  hasFile?: boolean;
  uploadedByRole?: UserRole;
  issuer?: string;
  status?: 'Official & Sealed' | 'Customs Cleared' | 'Verified' | 'Proforma' | 'Draft';
  certificateNo?: string;
}

export interface Notification {
  id: string;
  role: UserRole;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  route: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  priceLabel: string;
}

export interface ActivityLogItem {
  text: string;
  time: string;
}

export interface SustainabilityUpdate {
  id: string;
  title: string;
  desc: string;
  status: 'Published' | 'Draft';
  date: string;
}

export interface Certification {
  id: string;
  title: string;
  category: string;
  issueDate: string;
  expiryDate: string;
  status: 'Active' | 'In Progress' | 'Expired';
  published: boolean;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  company: string;
  country: string;
  product: string;
  quantity?: string;
  unit?: string;
  incoterm?: string;
  message?: string;
  status: string;
  created_at?: string;
}

export const emptyUser: User = {
  id: '',
  role: 'buyer',
  name: '',
  email: '',
  company: '',
  initials: '',
};

export interface DeliveryMethod {
  id: string;
  marketType: MarketType;
  eligibleAccountTypes?: EligibleAccountTypes;
  name: string;
  description: string;
  estimatedWindow?: string;
  feeStructure?: string;
  isActive: boolean;
}

export interface HeroContent {
  eyebrow: string;
  headline: string;
  description: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  highlights: string[];
}

export interface SeasonalCropItem {
  id: string;
  crop: string;
  category: string;
  belt: string;
  window: string;
  status: string;
  badge: string;
  indicator: string;
  description: string;
  specs: string;
  isActive: boolean;
}

export interface OperationalPillarItem {
  id: string;
  number: string;
  title: string;
  tag: string;
  description: string;
}

export interface InfrastructureMetric {
  value: string;
  label: string;
  subtext: string;
}

export interface InfrastructureContent {
  headline: string;
  description: string;
  facilityStory: string;
  metrics: InfrastructureMetric[];
}

export interface SustainabilityInitiative {
  title: string;
  desc: string;
}

export interface SustainabilityContent {
  headline: string;
  description: string;
  farmerCount: string;
  spoilageReduction: string;
  initiatives: SustainabilityInitiative[];
}

export interface CertificationItem {
  id: string;
  authority: string;
  fullName: string;
  scope: string;
  status: string;
  statusType: string;
  isPublished: boolean;
}

export interface ContactInfoContent {
  phone: string;
  phoneWhatsApp: string;
  email: string;
  supportEmail: string;
  processingPlantAddress: string;
  poBox?: string;
  gpsAddress?: string;
  coastalHubAddress: string;
}

export interface SiteSectionResponse {
  key: string;
  title: string;
  subtitle: string;
  content_data: any;
  is_published: boolean;
  updated_at: string;
}

export type AdminInvitationStatus = 'pending' | 'expired' | 'accepted' | 'revoked';

export interface AdminInvitation {
  id: string;
  email: string;
  name: string;
  roleTitle: string;
  status: AdminInvitationStatus;
  invitedByName: string;
  expiresAt: string;
  acceptedAt?: string | null;
  createdAt: string;
  emailSent?: boolean | null;
  emailError?: string | null;
}

export interface InvitationVerifyInfo {
  valid: boolean;
  name: string;
  email: string;
  roleTitle: string;
  invitedByName: string;
  expiresAt: string;
}

export interface PaystackConfig {
  configured: boolean;
  mode: 'test' | 'live' | 'unconfigured';
  enabledCurrencies: string[];
  channels: string[];
}

export interface PaystackInitResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
  amount: number;
  currency: CurrencyType;
  mode: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  buyerId: string;
  provider: string;
  reference: string;
  providerTransactionId?: string | null;
  currency: CurrencyType;
  amountMinor: number;
  amountMajor: number;
  channel: string;
  channelDetail: string;
  status: 'initialized' | 'success' | 'failed' | 'abandoned' | string;
  gatewayResponse: string;
  customerEmail: string;
  mode: 'test' | 'live' | string;
  paidAt?: string | null;
  createdAt: string;
}

export interface PaystackVerifyResult {
  verified: boolean;
  status: string;
  alreadySettled: boolean;
  transaction: PaymentTransaction;
  order: Order;
}

export interface CurrencyLedgerTotals {
  currency: CurrencyType;
  collected: number;
  outstanding: number;
  paystackSettled: number;
  paidOrdersCount: number;
  depositOrdersCount: number;
  unpaidOrdersCount: number;
  proofPendingCount: number;
}

export interface PendingProofOrderItem {
  orderId: string;
  buyerCompany: string;
  currency: CurrencyType;
  orderTotal: string;
  balance: string;
  paymentRef: string;
  paymentDate: string;
  paymentMethodUsed: string;
  hasPaymentProof: boolean;
}

export interface AdminLedgerTransactionItem extends PaymentTransaction {
  buyerCompany: string;
  orderPaymentStatus: string;
}

export interface AdminPaymentLedgerResponse {
  ghs: CurrencyLedgerTotals;
  usd: CurrencyLedgerTotals;
  pendingProofs: PendingProofOrderItem[];
  transactions: AdminLedgerTransactionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type AuditSeverity = 'info' | 'warning' | 'critical';
export type AuditCategory =
  | 'auth'
  | 'orders'
  | 'payments'
  | 'buyers'
  | 'products'
  | 'documents'
  | 'content'
  | 'system';

export interface AuditLogEntry {
  id: string;
  createdAt: string;
  actorId?: string | null;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  category: AuditCategory | string;
  action: string;
  severity: AuditSeverity | string;
  status: 'success' | 'failed' | string;
  resourceType?: string | null;
  resourceId?: string | null;
  resourceLabel?: string | null;
  summary: string;
  changes: Record<string, any>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuditLogListResponse {
  items: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogQueryParams {
  category?: string;
  severity?: string;
  status?: string;
  actor?: string;
  resourceType?: string;
  resourceId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}
