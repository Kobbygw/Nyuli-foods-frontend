import {
  HeroContent,
  SeasonalCropItem,
  OperationalPillarItem,
  InfrastructureContent,
  SustainabilityContent,
  CertificationItem,
  ContactInfoContent,
} from '@/types';

export const DEFAULT_HERO_CONTENT: HeroContent = {
  eyebrow: '',
  headline: 'Ghanaian Produce for Local and Global Markets.',
  description:
    'Processed and cold-chained at origin in Ghana. Delivering premium produce to domestic businesses and international importers.',
  primaryCtaText: 'Order for Delivery in Ghana',
  primaryCtaLink: '/portal/catalog',
  secondaryCtaText: 'Request International Export',
  secondaryCtaLink: '#export-inquiry',
  highlights: [
    '-35°C IQF Blast Freezing at Origin',
    "Local Van & Global Reefer Corridors",
    'Export Phytosanitary & FDA Clearance',
  ],
};

export const DEFAULT_OPERATIONAL_PILLARS: OperationalPillarItem[] = [
  {
    id: 'p-1',
    number: '01',
    title: 'Direct Farm-Gate Sourcing',
    tag: 'Ghana Smallholder Network',
    description:
      'Sourcing directly from verified smallholder farmers and agricultural cooperatives across Ghana to guarantee harvest freshness and traceability.',
  },
  {
    id: 'p-2',
    number: '02',
    title: 'Origin Cryogenic Freezing',
    tag: 'IQF Cold-Chain Processing',
    description:
      'Modern blast-freezing and hygienic processing lock in cellular integrity, natural flavor, and nutritional quality soon after harvest.',
  },
  {
    id: 'p-3',
    number: '03',
    title: 'Dual Cold-Chain Logistics',
    tag: 'Ghana Road + Global Export',
    description:
      'Temperature-controlled road delivery serving domestic wholesale businesses across Ghana, backed by export freight corridors for international buyers.',
  },
  {
    id: 'p-4',
    number: '04',
    title: 'Quality & Export Compliance',
    tag: 'Food Safety & Statutory Docs',
    description:
      'Structured food safety protocols and export documentation including Phytosanitary Certificates, Bills of Lading, and commercial invoices.',
  },
];

export const DEFAULT_SEASONAL_CROPS: SeasonalCropItem[] = [
  {
    id: 'crop-1',
    crop: 'Pona White Yam (Fresh & IQF)',
    category: 'Tubers & Frozen Produce',
    belt: 'Ghana Growing Regions',
    window: 'Peak Harvest: August — March',
    status: 'Harvest & Processing Active',
    badge: 'Active Processing',
    indicator: 'bg-emerald-500',
    description:
      'Direct farm intake, sanitization, blast-freezing, and vacuum packing for domestic and export markets.',
    specs: 'Cartons (10kg / 20kg) • Domestic Road & Export Freight',
    isActive: true,
  },
  {
    id: 'crop-2',
    crop: 'Raw Cashew Nuts (W320 Grade)',
    category: 'Tree Nuts & Kernels',
    belt: 'Ghana Growing Regions',
    window: 'Season: February - June',
    status: 'Seasonal Allocations Open',
    badge: 'Allocations Open',
    indicator: 'bg-amber-500',
    description:
      'Cooperative aggregation, moisture-controlled storage, and export-grade quality inspection.',
    specs: 'Jute Bags (80kg) / Cartons • Dry Staging',
    isActive: true,
  },
  {
    id: 'crop-3',
    crop: 'Grade-A Unrefined Shea Butter',
    category: 'Agro-Processing & Lipids',
    belt: 'Ghana Partner Cooperatives',
    window: 'Year-Round Intake (May - Oct Peak)',
    status: 'Standard Master Cartons Available',
    badge: 'Ready to Dispatch',
    indicator: 'bg-forest',
    description:
      'Cold-pressed by partner women cooperatives; filtered and graded to food and cosmetic standards.',
    specs: 'Export Cartons (25kg) • Domestic & International',
    isActive: true,
  },
  {
    id: 'crop-4',
    crop: 'Hot Chili Pepper & Ginger',
    category: 'Spices & Culinary Aromatics',
    belt: 'Ghana Growing Regions',
    window: 'Intake: November - March',
    status: 'Forward Booking Available',
    badge: 'Forward Booking',
    indicator: 'bg-slate-400',
    description:
      'Partner smallholder farms; cleaned, graded, and pre-cooled for domestic wholesale or export dispatch.',
    specs: 'Corrugated Cartons (5kg / 10kg) • Road / Air / Sea',
    isActive: true,
  },
];

export const DEFAULT_INFRASTRUCTURE: InfrastructureContent = {
  headline: 'Origin Agricultural Processing Meets Modern Food Logistics',
  description:
    'NYULI Foods coordinates hygienic origin processing, cold storage, and reliable distribution serving both Ghanaian businesses and international importers.',
  facilityStory:
    'Our processing workflow focuses on rapid post-harvest cooling, hygienic preparation, and unbroken cold-chain handling—from local wholesale deliveries across Ghana to export-ready shipments.',
  metrics: [
    {
      value: '24–48 Hrs',
      label: 'Domestic Delivery Target',
      subtext: 'Direct to kitchens, hotels & retail across Ghana',
    },
    {
      value: '-18°C',
      label: 'Cold-Chain Standard',
      subtext: 'Continuous frozen storage and handling',
    },
    {
      value: '100%',
      label: 'Batch Traceability',
      subtext: 'Structured lot tracking from intake to delivery',
    },
    {
      value: 'Dual',
      label: 'Market Fulfillment',
      subtext: 'Ghana domestic wholesale and global export',
    },
  ],
};

export const DEFAULT_SUSTAINABILITY: SustainabilityContent = {
  headline: 'Rooted in Community. Committed to Smallholder Prosperity.',
  description:
    'Over 70% of Ghana\'s agricultural output originates from smallholder family farms. NYULI Foods provides guaranteed off-take contracts and prompt electronic payments at harvest.',
  farmerCount: '1,200+',
  spoilageReduction: '42%',
  initiatives: [
    {
      title: 'Guaranteed Off-Take Contracts',
      desc: 'Protecting smallholders against post-harvest market glut by purchasing produce directly at agreed fair farm-gate pricing.',
    },
    {
      title: 'Women Cooperative Agro-Processing',
      desc: 'Partnering directly with women-led shea butter and cassava processing collectives across Northern and Bono East Ghana.',
    },
    {
      title: 'Zero-Waste Agrarian Processing',
      desc: 'Diverting agricultural bi-products into organic soil compost and livestock feed at our processing plant.',
    },
  ],
};

export const DEFAULT_CERTIFICATIONS: CertificationItem[] = [
  {
    id: 'cert-1',
    authority: 'Ghana FDA',
    fullName: 'Food and Drugs Authority, Republic of Ghana',
    scope: 'Processing Facility Hygiene & Export Permitting',
    status: 'In Progress',
    statusType: 'in-progress',
    isPublished: true,
  },
  {
    id: 'cert-2',
    authority: 'PPRSD Ghana',
    fullName: 'Plant Protection & Regulatory Services Directorate',
    scope: 'Crop Phytosanitary Inspection & Pest Freedom Certification',
    status: 'Consignment-Certified',
    statusType: 'active',
    isPublished: true,
  },
  {
    id: 'cert-3',
    authority: 'Phytosanitary Certificates',
    fullName: 'International Plant Protection Convention (IPPC) Standard',
    scope: 'Issued per export container loaded at Port of Tema',
    status: 'Per Shipment',
    statusType: 'active',
    isPublished: true,
  },
  {
    id: 'cert-4',
    authority: 'HACCP Standard',
    fullName: 'Hazard Analysis and Critical Control Points',
    scope: 'Processing line monitoring, temperature CCPs, sanitation logs',
    status: 'In Progress',
    statusType: 'in-progress',
    isPublished: true,
  },
  {
    id: 'cert-5',
    authority: 'ISO 22000 / FSSC',
    fullName: 'International Food Safety Management System',
    scope: 'Comprehensive organizational food safety validation',
    status: 'Roadmap Milestone',
    statusType: 'planned',
    isPublished: true,
  },
];

export const DEFAULT_CONTACT_INFO: ContactInfoContent = {
  phone: '+233 24 450 2917',
  phoneWhatsApp: '+233 24 450 2917',
  email: 'sales@nyulifoods.com',
  supportEmail: 'sales@nyulifoods.com',
  processingPlantAddress: 'Plot 54, Aburaso - Gyabeng Street',
  poBox: 'P.O. Box NT 100, Kumasi, Ghana',
  gpsAddress: 'AK-W535-55450',
  coastalHubAddress: 'P.O. Box NT 100, Kumasi, Ghana | GPS: AK-W535-55450',
};
