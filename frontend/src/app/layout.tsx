import type { Metadata, Viewport } from 'next';
import './globals.css';
import OfflineSupport from '@/components/OfflineSupport';
import SessionGuard from '@/components/SessionGuard';

export const metadata: Metadata = {
  title: 'LINKO RECEIPT — Built to last',
  description: 'Simple, professional business receipts. Made in Nigeria but Trusted Globally.',
  applicationName: 'LINKO RECEIPT',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'LINKO Receipt', statusBarStyle: 'default' },
  icons: {
    icon: [
      { url: '/linko-icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/linko-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#14233d',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <OfflineSupport />
        <SessionGuard />
        {children}
      </body>
    </html>
  );
}