export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://nyulifoods.com'
).replace(/\/$/, '');

export const SITE_NAME = 'NYULI Foods';

export const DEFAULT_SEO_DESCRIPTION =
  'NYULI Foods processes and delivers Ghanaian agricultural produce with unbroken cold-chain handling for domestic wholesale across Ghana and international export markets.';

export const API_V1_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  'https://nyuli-foods-backend.onrender.com/api/v1'
).replace(/\/$/, '');

export interface PublicProductDTO {
  id: string;
  name: string;
  category: string;
  short_desc?: string;
  full_desc?: string;
  image?: string;
  gallery?: string[];
  packaging?: string;
  packaging_type?: string;
  processing_type?: string;
  moq?: string;
  storage?: string;
  shelf_life?: string;
  availability?: string;
  price_mode?: string;
  pricing_unit?: string;
  weight_per_carton?: number;
  price_ghs?: number | null;
  price_usd?: number | null;
  wholesale_min_cartons?: number | null;
  wholesale_price_ghs?: number | null;
  wholesale_price_usd?: number | null;
  show_price_public?: boolean;
  hs_code?: string;
  published_public?: boolean;
}

export async function fetchPublicProductsForSEO(): Promise<PublicProductDTO[]> {
  try {
    const res = await fetch(`${API_V1_URL}/products?public_only=true`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function fetchPublicProductById(
  id: string
): Promise<PublicProductDTO | null> {
  try {
    const res = await fetch(`${API_V1_URL}/products/${encodeURIComponent(id)}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.published_public === false) return null;
    return data;
  } catch {
    return null;
  }
}
