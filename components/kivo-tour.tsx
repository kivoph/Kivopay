"use client";
import { useEffect, useState } from "react";

const steps: [string | null, string, string][] = [
    [null, "Mabuhay! I’m your KIVOpay bird", "I’ll show you around your new app. It only takes a minute."],
    ["balance", "Your balance", "This is the money you have available right now."],
    ["income", "Income", "See how much came in this month, like sweldo or raket."],
    ["expenses", "Expenses", "Track where your money goes: food, pamasahe, load and bills."],
    ["budget", "Monthly budget", "This bar shows how much of your budget you’ve used."],
    ["goal", "Savings goal", "Saving for a trip home or a beach weekend? Watch your progress here."],
    ["savings", "Savings", "Your total set aside. Even small amounts add up."],
    ["nav", "Move around", "Switch between Home, Wallet, Budget and Reports."],
    [null, "Stay safe", "Never share your OTP or password, even with someone claiming to be from KIVOpay."]
];

const css = `#kp-tour *{box-sizing:border-box;margin:0}#kp-box{color:#0b1b4a;text-align:left}@keyframes float{50%{transform:translateY(-6px)}}
#kp-tour{position:fixed;inset:0;z-index:999}
#kp-spot{position:fixed;border-radius:20px;box-shadow:0 0 0 4px #35d6f5,0 0 0 9999px #07143acc;transition:all .4s ease}
#kp-box{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:390px;margin:auto;background:#fff;border-radius:22px;padding:18px}
#kp-box.top{bottom:auto;top:calc(90px + env(safe-area-inset-top,0px))}
#kp-bird{position:absolute;width:96px;right:12px;top:-74px;animation:float 1.6s ease-in-out infinite}
#kp-bird .wing{transform-origin:40px 58px;animation:flap .5s ease-in-out infinite alternate}
@keyframes flap{to{transform:rotate(-28deg)}}
#kp-box h2{font-size:1.15rem;margin-bottom:6px;padding-right:90px}
#kp-box p{line-height:1.5;color:#334155}
#kp-count{color:#64748b;font-size:.85rem}
.kp-act{display:flex;gap:8px;margin-top:12px;align-items:center}
.kp-act button{border:0;border-radius:12px;padding:11px 16px;font-family:inherit;font-weight:600;font-size:.95rem;background:#eaf2ff;color:#0866f2;cursor:pointer}
.kp-act #kp-next{background:#0866f2;color:#fff}
.kp-act #kp-skip{background:none;margin-right:auto;padding-left:0}
@media(prefers-reduced-motion:reduce){#kp-tour *{animation:none!important;transition:none!important}}
`;

export default function KivoTour({ userId }: { userId: string }) {
  const [i, setI] = useState(-1); // -1 = hidden
  const [spot, setSpot] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [top, setTop] = useState(false);
  const key = `kivopay-tour-${userId}`;

  useEffect(() => {
    try {
      if (localStorage.getItem(key) !== "done") setI(0);
    } catch {
      setI(0);
    }
  }, [key]);

  useEffect(() => {
    if (i < 0) return;
    const place = () => {
      const name = steps[i][0];
      const el = name ? document.querySelector(`[data-tour="${name}"]`) : null;
      if (!el) {
        setTop(false);
        setSpot({ left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 });
        return;
      }
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      setTop(r.bottom > innerHeight - 320);
      setSpot({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [i]);

  if (i < 0) return null;

  const end = () => {
    try {
      localStorage.setItem(key, "done");
    } catch {}
    setI(-1);
  };
  const last = i === steps.length - 1;

  return (
    <div id="kp-tour" role="dialog" aria-modal="true" aria-labelledby="kp-title">
      <style>{css}</style>
      <div id="kp-spot" style={spot} />
      <div id="kp-box" className={top ? "top" : ""}>
        <svg id="kp-bird" viewBox="0 0 100 100" aria-hidden="true">
          <path fill="#0866f2" d="M22 62L4 54l6 22z"/>
          <ellipse cx="50" cy="60" rx="32" ry="29" fill="#22aef0"/>
          <ellipse cx="57" cy="70" rx="21" ry="17" fill="#eaf8ff"/>
          <circle cx="62" cy="38" r="22" fill="#22aef0"/>
          <path fill="#2f4fe0" d="M41 33q18-30 43 0q-20-9-43 0"/>
          <circle cx="69" cy="37" r="6" fill="#0b1b4a"/><circle cx="71" cy="35" r="2" fill="#fff"/>
          <path fill="#ffb627" d="M82 39l17 6-17 7z"/>
          <path className="wing" fill="#0866f2" d="M40 55q-30 2-27 26q24 4 39-16z"/>
          <path stroke="#ffb627" strokeWidth="4" d="M44 87v9M59 87v9"/>
        </svg>
        <span id="kp-count">Step {i + 1} of {steps.length}</span>
        <h2 id="kp-title">{steps[i][1]}</h2>
        <p aria-live="polite">{steps[i][2]}</p>
        <div className="kp-act">
          <button id="kp-skip" onClick={end}>Skip</button>
          {i > 0 && <button onClick={() => setI(i - 1)}>Back</button>}
          <button id="kp-next" onClick={last ? end : () => setI(i + 1)}>
            {last ? "Start using KIVOpay" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
