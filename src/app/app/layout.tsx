'use client';
import { AppProvider } from '@/components/workspace';
import { Shell } from '@/components/shell';
import { Guide } from '@/components/guide';
import { Presence } from '@/components/presence';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppProvider><Shell>{children}<Guide /><Presence /></Shell></AppProvider>;
}
