import type { ReactNode } from "react";

const css = `
@keyframes kivo-float { 0%,100% { translate: 0 0; rotate: -1deg } 50% { translate: 0 -16px; rotate: 1deg } }
.kivo-float { animation: kivo-float 5s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .kivo-float { animation: none } }
`;

// Wrap each phone (or card). Give the second one delay={2.5} so they move opposite each other.
export default function KivoFloat({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <div className="kivo-float" style={{ animationDelay: `-${delay}s`, flexShrink: 0 }}>
      <style>{css}</style>
      {children}
    </div>
  );
}
