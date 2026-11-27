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
  secondaryCtaLink: '/portal/catalog',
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
    tag: 'Techiman & Northern Belts',
    description:
      'Aggregating directly from verified smallholder farmer cooperatives across the Bono East, Ashanti, and Northern belts to guarantee origin freshness.',
  },
  {
    id: 'p-2',
    number: '02',
    title: 'Origin Cryogenic Freezing',
    tag: '-35°C IQF Blast Freezing',
    description:
      'State-of-the-art IQF tunnels in Techiman lock in cellular integrity, natural flavor, and nutritional profiles within hours of field harvest.',
  },
  {
    id: 'p-3',
    number: '03',
    title: 'Dual Cold-Chain Fleet',
    tag: 'Ghana Road + Global Ocean Reefer',
    description:
      'Multi-temperature road delivery vans serving domestic wholesale across Accra/Tema, backed by sea reefer containers departing ex-Port of Tema.',
  },
  {
    id: 'p-4',
    number: '04',
    title: 'Phytosanitary & Export Docs',
    tag: 'FDA, GEPA, PPRSD Certified',
    description:
      'Complete statutory documentation including Phytosanitary Certificates, Bills of Lading, EUR1 certificates, and FDA laboratory analysis.',
  },
];

export const DEFAULT_SEASONAL_CROPS: SeasonalCropItem[] = [
  {
    id: 'crop-1',
    crop: 'Pona White Yam (Fresh & IQF)',
    category: 'Tubers & Frozen Produce',
    belt: 'Atebubu & Techiman Belts',
    window: 'Peak Harvest: August — March',
    status: 'Peak Harvest & Freezing Active',
    badge: 'Active Processing',
    indicator: 'bg-emerald-500',
    description:
      'Direct farm-gate intake, sanitization, blast-freezing (-35°C), and vacuum packing ex-origin plant.',
    specs: 'Cartons (10kg / 20kg) • Reefer Sea Freight (-18°C)',
    isActive: true,
  },
  {
    id: 'crop-2',
    crop: 'Raw Cashew Nuts (W320 Grade)',
    category: 'Tree Nuts & Kernels',
    belt: 'Bono East Agricultural Zone',
    window: 'Season: February — June',
    status: 'Q1 Export Allocations Open',
    badge: 'Allocations Open',
    indicator: 'bg-amber-500',
    description:
      'Cooperative aggregation, moisture-controlled warehousing, and phytosanitary inspection ex-Wenchi.',
    specs: 'Jute Bags (80kg) / Cartons • Dry FCL Staging',
    isActive: true,
  },
  {
    id: 'crop-3',
    crop: 'Grade-A Unrefined Shea Butter',
    category: 'Agro-Processing & Lipids',
    belt: 'Northern Processing Center',
    window: 'Year-Round Intake (May — Oct Peak)',
    status: 'Standard Master Cartons In Stock',
    badge: 'Ready to Dispatch',
    indicator: 'bg-forest',
    description:
      'Cold-pressed by certified women cooperatives; filtered and tested to export cosmetic & food standards.',
    specs: 'Export Cartons (25kg) • Standard Ocean Container',
    isActive: true,
  },
  {
    id: 'crop-4',
    crop: 'Hot Chili Pepper & Ginger',
    category: 'Spices & Culinary Aromatics',
    belt: 'Eastern Agricultural Corridor',
    window: 'Intake: November — March',
    status: 'Harvest Window Sched. Dec 2026',
    badge: 'Forward Booking',
    indicator: 'bg-slate-400',
    description:
      'Contracted smallholder farming belts; stem-trimmed, air-dried, and pre-cooled for container stuffing.',
    specs: 'Corrugated Cartons (5kg / 10kg) • Air / Reefer',
    isActive: true,
  },
];

export const DEFAULT_INFRASTRUCTURE: InfrastructureContent = {
  headline: 'Origin Agrarian Processing Meets International Food Logistics',
  description:
    'NYULI Foods operates modern processing facilities positioned directly in Ghana\'s prime agricultural heartland, coupled with coastal staging at Port of Tema.',
  facilityStory:
    'Our Techiman facility features cryogenic blast-freezing tunnels operating at -35°C to arrest cellular degradation within hours of harvest. In transit, our temperature-logged reefer fleet maintains a continuous -18°C cold chain to Port of Tema quayside.',
  metrics: [
    {
      value: '5,000 MT',
      label: 'Annual Cold Storage Capacity',
      subtext: 'Continuous -18°C temperature monitoring',
    },
    {
      value: '-35°C',
      label: 'IQF Blast Tunnel Temperature',
      subtext: 'Fast-freeze cell preservation at origin',
    },
    {
      value: '100%',
      label: 'Farm-Gate Traceability',
      subtext: 'Digital batch tracking from grower to port',
    },
    {
      value: '24–48 Hrs',
      label: 'Domestic Road Fulfillment',
      subtext: 'Direct to kitchens & retail across Ghana',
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
  phone: '+233 30 200 0000',
  phoneWhatsApp: '+233 24 123 4567',
  email: 'sales@nyulifoods.com',
  supportEmail: 'operations@nyulifoods.com',
  processingPlantAddress: 'Techiman Agro-Processing Industrial Zone, Bono East Region, Ghana',
  coastalHubAddress: 'Port of Tema Export Cold Storage Facility, Greater Accra, Ghana',
};
