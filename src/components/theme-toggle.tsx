'use client';

export function ThemeToggle() {
  const flip = () => {
    const dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  };
  return (
    <button type="button" onClick={flip} aria-label="Switch light or dark theme"
      className="fixed left-1/2 top-5 z-50 h-8 w-14 -translate-x-1/2 rounded-full border border-[#9cc6ff] bg-[#cfe3ff] p-1 shadow-lg transition-colors [.dark_&]:bg-[#0866f5]">
      <span className="block h-[22px] w-[22px] rounded-full bg-[#fff] shadow transition-transform [.dark_&]:translate-x-6" />
    </button>
  );
}
