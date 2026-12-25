"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ inline = false, className = "" }: { inline?: boolean; className?: string }) {
  // Sa tabi ng Sign in lang lalabas. Wala nang toggle sa gitna.
  if (!inline) return null;

  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch light or dark theme"
      className={`relative h-8 w-14 shrink-0 rounded-full border border-[#9cc6ff] bg-[#cfe3ff] p-1 transition-colors [.dark_&]:bg-[#0866f5] ${className}`}
    >
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#fff] text-[#0866f5] shadow transition-transform [.dark_&]:translate-x-6">
        <Sun size={14} className="[.dark_&]:hidden" />
        <Moon size={14} className="hidden [.dark_&]:block" />
      </span>
    </button>
  );
}
