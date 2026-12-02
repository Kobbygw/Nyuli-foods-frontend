import { ImageResponse } from 'next/og';

export const alt = 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#004B2B',
          padding: '64px 72px',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
          borderBottom: '12px solid #F4B927',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: '0.14em' }}>
              NYULI
            </span>
            <span
              style={{
                fontSize: 34,
                fontWeight: 600,
                letterSpacing: '0.14em',
                color: '#F4B927',
              }}
            >
              FOODS
            </span>
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#D4E4D2',
              border: '1px solid rgba(212,228,210,0.35)',
              padding: '8px 18px',
              borderRadius: '4px',
            }}
          >
            nyulifoods.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '960px' }}>
          <div
            style={{
              fontSize: 56,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
            }}
          >
            Ghanaian Agricultural Produce for Local &amp; Global Markets.
          </div>
          <div style={{ fontSize: 24, lineHeight: 1.45, color: '#E8F0E7' }}>
            Origin processing, unbroken cold-chain handling, and reliable wholesale &amp; export fulfillment from Ghana.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '32px',
            fontSize: 18,
            color: '#F4B927',
            fontWeight: 600,
          }}
        >
          <span>Ghana Domestic Wholesale</span>
          <span style={{ color: 'rgba(255,255,255,0.35)' }}>•</span>
          <span>International Export</span>
          <span style={{ color: 'rgba(255,255,255,0.35)' }}>•</span>
          <span>Cold-Chain Quality</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
