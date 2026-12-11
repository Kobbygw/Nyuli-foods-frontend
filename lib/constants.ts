export const SHIPMENT_MILESTONES = [
  'Order Confirmed',
  'Sourcing & Processing',
  'Phytosanitary Inspection & Packaging',
  'Dispatched / Exported',
  'In Transit',
  'Delivered',
] as const;

export const DOMESTIC_MILESTONES = [
  'Order Confirmed',
  'Packhouse Prep & IQF Freezing',
  'Cold-Hub Depot Staging',
  'Dispatched for Road Delivery',
  'Delivered to Premises',
] as const;

export const DOMESTIC_INDIVIDUAL_MILESTONES = [
  'Order Confirmed',
  'Order Packing & Cold Prep',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
] as const;

export const DOMESTIC_PICKUP_MILESTONES = [
  'Order Confirmed',
  'Order Packing & Cold Prep',
  'Staged in Cold Room',
  'Ready for Depot Pickup',
  'Collected at Depot',
] as const;

export const AIR_PARCEL_MILESTONES = [
  'Order Confirmed',
  'Packhouse Prep & Cold Packing',
  'Export Air Clearance',
  'Dispatched via Air Express',
  'Delivered to Address',
] as const;

export const GHANA_REGIONS = [
  'Greater Accra',
  'Ashanti',
  'Western',
  'Central',
  'Eastern',
  'Volta',
  'Northern',
  'Bono East',
  'Bono',
  'Ahafo',
  'Upper East',
  'Upper West',
  'Oti',
  'Western North',
  'Savannah',
  'North East',
] as const;

export const GHANA_MAJOR_CITIES = [
  'Accra',
  'Tema',
  'Kumasi',
  'Takoradi',
  'Sekondi',
  'Sunyani',
  'Techiman',
  'Koforidua',
  'Cape Coast',
  'Tamale',
  'Ho',
  'Bolgatanga',
  'Wa',
  'Obuasi',
  'Nkawkaw',
] as const;

export const DOMESTIC_DELIVERY_METHODS = [
  'Cold-Chain Van Road Delivery to Door',
  'Cold-Store Hub Depot Pickup (Kumasi Head Office)',
  'Intercity Refrigerated Dispatch (Ghana)',
] as const;

export const PAYMENT_METHODS_DOMESTIC = [
  'Mobile Money (MTN MoMo / Telecel Cash)',
  'Direct Bank Transfer / Instant Pay (GhIPSS)',
  'Commercial Proforma / Purchase Order Invoice',
] as const;

export const INCOTERMS = [
  'FOB Port of Tema',
  'CIF Destination Port',
  'CFR (Cost & Freight)',
  'EXW (Ex Works Facility)',
] as const;

export const PORTS_OF_DESTINATION = [
  'Rotterdam, Netherlands',
  'London Gateway, United Kingdom',
  'Hamburg, Germany',
  'Port of Montreal, Canada',
  'Port of New York / New Jersey, USA',
  'Port of Antwerp, Belgium',
] as const;

export const PRODUCT_CATEGORIES = [
  'Frozen Produce',
  'Custom Processing',
  'Expanding Range',
] as const;

export const PACKAGING_OPTIONS = [
  'Bulk Cartons',
  'Vacuum Packs',
  'Retail Pouches',
  'Food Service Bags',
  'Custom Packaging',
] as const;

export const AVAILABILITY_STATUSES = [
  'In Stock',
  'Seasonal',
  'Out of Stock',
] as const;

export const DOCUMENT_TYPES = [
  'Proforma Invoice',
  'Commercial Invoice',
  'Packing List',
  'Phytosanitary Certificate',
  'Bill of Lading',
  'Air Waybill',
  'Other Documents',
] as const;
