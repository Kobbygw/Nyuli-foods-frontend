import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/products',
          '/products/',
          '/about',
          '/sustainability',
          '/food-safety',
          '/contact',
        ],
        disallow: [
          '/admin',
          '/admin/',
          '/portal',
          '/portal/',
          '/api',
          '/api/',
          '/invite',
          '/invite/',
          '/reset-password',
          '/forgot-password',
          '/pending-approval',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
