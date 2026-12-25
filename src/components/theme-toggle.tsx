"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";

function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {}
}

export function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const path = usePathname();
  // one value for all user pages, so the switch is not removed when moving between them
  const pathname = path.startsWith("/app") ? "/app" : path;
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (inline) return;
    const span = document.createElement("span");
    const eyes = new Map<HTMLInputElement, HTMLButtonElement>();

    function sync() {
      if (!span.isConnected) {
        if (pathname === "/") {
          const link = document.querySelector<HTMLAnchorElement>('header a[href="/login"]');
          if (link && !link.parentElement?.querySelector("[data-theme-toggle]")) {
            span.className = "ml-auto flex items-center sm:ml-4";
            link.style.marginLeft = "0";
            link.before(span);
          }
        } else if (pathname === "/login") {
          const card = document.querySelector("main h1")?.parentElement;
          if (card) {
            span.className = "absolute right-4 top-4 flex";
            card.appendChild(span);
          }
        } else if (pathname.startsWith("/app")) {
          // Tabi ng notification bell
          const bell = Array.from(document.querySelectorAll("svg.lucide-bell"))
            .map((svg) => svg.closest<HTMLElement>("a, button"))
            .find((el) => el && el.offsetParent !== null);
          if (bell) {
            span.className = "ml-auto mr-2 flex items-center";
            bell.before(span);
          }
        }
      }

      eyes.forEach((button, input) => {
        if (!input.isConnected) {
          button.remove();
          eyes.delete(input);
        }
      });
      document.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach((input) => {
        if (eyes.has(input) || input.parentElement?.querySelector("[aria-pressed]")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Show password";
        button.className = "ml-auto block text-sm font-medium text-brand";
        button.setAttribute("aria-pressed", "false");
        button.onclick = () => {
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          button.textContent = show ? "Hide password" : "Show password";
          button.setAttribute("aria-pressed", String(show));
        };
        eyes.set(input, button);
        input.after(button);
      });
    }

    const observer = new MutationObserver(sync);
    const timer = setTimeout(() => {
      sync();
      observer.observe(document.body, { childList: true, subtree: true });
    }, 100);
    setHost(span);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      span.remove();
      eyes.forEach((button, input) => {
        input.type = "password";
        button.remove();
      });
    };
  }, [pathname, inline]);

  const button = (
    <button
      type="button"
      data-theme-toggle
      onClick={toggleTheme}
      aria-label="Switch light or dark theme"
      className="relative h-8 w-14 shrink-0 rounded-full border border-[#9cc6ff] bg-[#cfe3ff] p-1 transition-colors [.dark_&]:bg-[#0866f5]"
    >
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#fff] text-[#0866f5] shadow transition-transform [.dark_&]:translate-x-6">
        <Sun size={14} className="[.dark_&]:hidden" />
        <Moon size={14} className="hidden [.dark_&]:block" />
      </span>
    </button>
  );

  if (inline) return button;
  return host ? createPortal(button, host) : null;
}
