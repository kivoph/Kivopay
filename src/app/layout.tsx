import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'KIVOPAY', description: 'Your Money. Your Business. One Platform.', icons: { icon: '/icon.png', apple: '/icon.png' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
