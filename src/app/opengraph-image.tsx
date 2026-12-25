import { ImageResponse } from 'next/og';

export const alt = 'Reza Aditya Shaputra — Fullstack Web Developer & UI/UX Designer';
export const size = { width: 1200, height: 630 };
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
          backgroundColor: '#0B0F0D',
          color: '#F1F5F9',
          padding: '72px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            fontSize: '22px',
            color: '#10B981',
            fontWeight: 700,
          }}
        >
          <span>RA</span>
          <span style={{ color: '#475569' }}>•</span>
          <span style={{ color: '#94A3B8', fontWeight: 500 }}>
            SMKN 12 Jakarta — Rekayasa Perangkat Lunak
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, lineHeight: 1.08, letterSpacing: '-0.03em' }}>
            Reza Aditya Shaputra
          </div>
          <div style={{ fontSize: '30px', color: '#94A3B8', lineHeight: 1.35 }}>
            Fullstack Web Developer & UI/UX Designer
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #1E293B',
            paddingTop: '28px',
            fontSize: '22px',
            color: '#94A3B8',
          }}
        >
          <span>Jakarta Utara, DKI Jakarta</span>
          <span style={{ color: '#10B981' }}>rezashptrx.my.id</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
