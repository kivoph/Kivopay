'use client';
import { useEffect } from 'react';

// Fades in [data-reveal] blocks on scroll. Without JavaScript they stay visible.
export function Reveal() {
  useEffect(() => {
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.remove('waiting');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(el => {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('waiting'); io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return null;
}
