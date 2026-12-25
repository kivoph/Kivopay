/** KIVI, the KIVOPAY bird. */
const css = `
.kivi-bob{animation:kivi-bob 3.2s ease-in-out infinite}
.kivi-wave{transform-origin:154px 128px;animation:kivi-wave 1.6s ease-in-out infinite}
.kivi-eyes{transform-origin:100px 88px;animation:kivi-blink 4.5s infinite}
@keyframes kivi-bob{50%{transform:translateY(-6px)}}
@keyframes kivi-wave{50%{transform:rotate(-14deg)}}
@keyframes kivi-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@media (prefers-reduced-motion:reduce){.kivi-bob,.kivi-wave,.kivi-eyes{animation:none}}
`;

export function Mascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="KIVI, the KIVOPAY bird">
      <style>{css}</style>
      <defs>
        <radialGradient id="kivi-body" cx=".36" cy=".26" r=".85">
          <stop offset="0" stopColor="#8ee8ff" /><stop offset=".48" stopColor="#219ff7" /><stop offset="1" stopColor="#0a44bd" />
        </radialGradient>
        <linearGradient id="kivi-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3fbcff" /><stop offset="1" stopColor="#083aa6" />
        </linearGradient>
        <radialGradient id="kivi-belly" cx=".5" cy=".28" r=".75">
          <stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#c6ebff" />
        </radialGradient>
        <linearGradient id="kivi-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#f5900b" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="190" rx="50" ry="6" fill="#0b1b4a" opacity=".13" />
      <g className="kivi-bob">
        <path d="M82 170v12m-11 3q11-9 22 0m25-15v12m-11 3q11-9 22 0" stroke="url(#kivi-gold)" strokeWidth="7" strokeLinecap="round" fill="none" />
        <g className="kivi-wave">
          <path d="M150 134c24-4 40-28 42-60-8 2-13 6-15 12 0-10-5-16-11-19-2 10-7 15-12 20-11 13-13 30-4 47z" fill="url(#kivi-wing)" />
        </g>
        <path d="M48 124c-24 4-37 22-37 46 7-1 12-4 16-9 0 7 3 11 8 13 15-7 27-25 13-50z" fill="url(#kivi-wing)" />
        <path d="M100 32c42 0 64 34 64 78 0 43-24 66-64 66s-64-23-64-66c0-44 22-78 64-78z" fill="url(#kivi-body)" />
        <path d="M96 36C82 29 76 16 86 7c0 9 4 13 10 14 0-12 9-20 24-17-12 5-17 14-14 30z" fill="url(#kivi-wing)" />
        <ellipse cx="72" cy="55" rx="17" ry="9" transform="rotate(-38 72 55)" fill="#fff" opacity=".3" />
        <path d="M100 116c25 0 43 13 43 31 0 17-18 27-43 27s-43-10-43-27c0-18 18-31 43-31z" fill="url(#kivi-belly)" />
        <path d="M82 148q6 7 12 0m12 0q6 7 12 0m-24 13q6 7 12 0" stroke="#9fd8fa" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <g className="kivi-eyes">
          <g fill="#fff"><ellipse cx="77" cy="88" rx="20" ry="23" /><ellipse cx="123" cy="88" rx="20" ry="23" /></g>
          <g fill="#0b1b4a"><ellipse cx="80" cy="91" rx="13" ry="16" /><ellipse cx="120" cy="91" rx="13" ry="16" /></g>
          <g fill="#2b8cff"><ellipse cx="80" cy="100" rx="8" ry="5" /><ellipse cx="120" cy="100" rx="8" ry="5" /></g>
          <g fill="#fff"><circle cx="85" cy="83" r="6" /><circle cx="125" cy="83" r="6" /><circle cx="75" cy="98" r="2.8" /><circle cx="115" cy="98" r="2.8" /></g>
        </g>
        <path d="M62 60q12-10 26-3m24 0q14-7 26 3" stroke="#08369a" strokeWidth="4" strokeLinecap="round" fill="none" />
        <g fill="#ff6f9f" opacity=".5"><ellipse cx="54" cy="115" rx="9" ry="6" /><ellipse cx="146" cy="115" rx="9" ry="6" /></g>
        <path d="M84 112q16-15 32 0-4 23-16 23t-16-23z" fill="url(#kivi-gold)" />
        <path d="M87 114q13 7 26 0-3 14-13 14t-13-14z" fill="#8a2c14" />
        <path d="M93 124q7-5 14 0-7 7-14 0z" fill="#ff7a7a" />
      </g>
    </svg>
  );
}
