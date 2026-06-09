import type { Metadata, Viewport } from 'next';
import { Heebo, Oswald } from 'next/font/google';
import './globals.css';
import ServiceWorker from '@/components/ServiceWorker';

const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  weight: ['400', '500', '700', '800', '900'],
  variable: '--font-heebo',
  display: 'swap',
});

// Condensed athletic display face for numbers, currency and English/proper names.
const oswald = Oswald({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-oswald',
  display: 'swap',
});

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const metadata: Metadata = {
  title: 'BUX כספים — ניהול פיננסי לעסק ולבית',
  description:
    'כלי ה-CFO של CrossFit BUX: כל ההכנסות וההוצאות, הפרדה בין עסק לבית, רווח אמיתי, מע״מ ותזרים — חודש אחר חודש. 🦌',
  manifest: `${basePath}/manifest.json`,
  applicationName: 'BUX כספים',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BUX כספים',
  },
  icons: {
    icon: `${basePath}/icons/icon-192.png`,
    apple: `${basePath}/icons/icon-192.png`,
  },
};

export const viewport: Viewport = {
  themeColor: '#1E4D2B',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} ${oswald.variable}`}>
      <body
        style={{
          ['--font-app' as any]: 'var(--font-heebo), system-ui, sans-serif',
        }}
      >
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
