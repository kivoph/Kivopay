'use client';
import { AppProvider } from '@/components/workspace';
import { Shell } from '@/components/shell';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppProvider><Shell>{children}</Shell></AppProvider>;
}
