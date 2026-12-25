'use client';
import { AppProvider } from '@/components/workspace';
import { Shell } from '@/components/shell';
import { Guide } from '@/components/guide';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppProvider><Shell>{children}<Guide /></Shell></AppProvider>;
}
