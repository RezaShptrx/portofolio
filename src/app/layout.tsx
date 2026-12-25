import type { Metadata } from 'next';
import { Bricolage_Grotesque, JetBrains_Mono, Work_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const workSans = Work_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://rezashptrx.my.id';
const siteTitle = 'Reza Aditya Shaputra — Fullstack Web Developer & UI/UX Designer';
const siteDescription =
  'Portofolio resmi Reza Aditya Shaputra, siswa RPL SMKN 12 Jakarta. Membangun aplikasi web modern, cepat, dan UI/UX yang ramah pengguna.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: '%s | Reza Aditya Shaputra',
  },
  description: siteDescription,
  keywords: [
    'Reza Aditya Shaputra',
    'Fullstack Web Developer',
    'UI/UX Designer',
    'Web Developer Jakarta',
    'SMKN 12 Jakarta',
    'Next.js',
    'React',
    'Portofolio Web Developer',
  ],
  authors: [{ name: 'Reza Aditya Shaputra', url: siteUrl }],
  creator: 'Reza Aditya Shaputra',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: siteUrl,
    siteName: 'Reza Aditya Shaputra',
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${workSans.variable} ${bricolageGrotesque.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased selection:bg-[#047857]/20 selection:text-[#047857] dark:selection:bg-[#10B981]/25 dark:selection:text-[#10B981]">
        {children}
      </body>
    </html>
  );
}
