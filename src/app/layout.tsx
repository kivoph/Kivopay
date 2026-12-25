import type { Metadata, Viewport } from 'next';
import { ThemeToggle } from '@/components/theme-toggle';
import './globals.css';
export const metadata: Metadata = { title: 'KIVOPAY', description: 'Your Money. Your Business. One Platform.', icons: { icon: '/icon.png', apple: '/icon.png' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };
const setTheme = "try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}";
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: setTheme }} /></head>
      <body>{children}<ThemeToggle /></body>
    </html>
  );
}
