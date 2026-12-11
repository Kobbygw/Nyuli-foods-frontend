export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://nyulifoods.com'
).replace(/\/$/, '');

export const SITE_NAME = 'NYULI Foods';

export const DEFAULT_SEO_DESCRIPTION =
  'NYULI Foods processes and delivers Ghanaian agricultural produce with unbroken cold-chain handling for domestic wholesale across Ghana and international export markets.';

export const API_V1_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'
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

export type PublicProductFetchResult =
  | { status: 'ok'; product: PublicProductDTO }
  | { status: 'not_found' }
  | { status: 'transient_error' };

async function fetchWithColdStartRetry(
  url: string,
  revalidateSeconds = 300,
  attempts = 2
): Promise<Response | null> {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, {
        next: { revalidate: revalidateSeconds },
        signal: AbortSignal.timeout(15000),
      });
      // Do not retry client errors (e.g. genuine 404); retry 5xx cold-start blips
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        return res;
      }
    } catch {
      // Timeout or transient network failure during backend cold start
    }
    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, 800));
    }
  }
  return null;
}

export async function fetchPublicProductsForSEO(): Promise<PublicProductDTO[]> {
  const res = await fetchWithColdStartRetry(`${API_V1_URL}/products?public_only=true`, 300, 2);
  if (!res || !res.ok) return [];
  try {
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export interface PublicSiteSectionDTO {
  key: string;
  title?: string;
  subtitle?: string;
  content_data?: Record<string, unknown>;
  is_published?: boolean;
  updated_at?: string;
}

export async function fetchPublicSiteContentForSEO(): Promise<Record<string, PublicSiteSectionDTO>> {
  const res = await fetchWithColdStartRetry(`${API_V1_URL}/content`, 300, 2);
  if (!res || !res.ok) return {};
  try {
    const data = await res.json();
    if (!Array.isArray(data)) return {};
    const map: Record<string, PublicSiteSectionDTO> = {};
    for (const item of data) {
      if (item && typeof item.key === 'string') {
        map[item.key] = item as PublicSiteSectionDTO;
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function fetchPublicProductSEO(id: string): Promise<PublicProductFetchResult> {
  const res = await fetchWithColdStartRetry(
    `${API_V1_URL}/products/${encodeURIComponent(id)}`,
    300,
    2
  );
  if (!res) {
    return { status: 'transient_error' };
  }
  if (res.status === 404 || res.status === 410) {
    return { status: 'not_found' };
  }
  if (!res.ok) {
    return { status: 'transient_error' };
  }
  try {
    const data = (await res.json()) as PublicProductDTO | null;
    if (!data || data.published_public === false) {
      return { status: 'not_found' };
    }
    return { status: 'ok', product: data };
  } catch {
    return { status: 'transient_error' };
  }
}

export async function fetchPublicProductById(
  id: string
): Promise<PublicProductDTO | null> {
  const res = await fetchPublicProductSEO(id);
  return res.status === 'ok' ? res.product : null;
}
