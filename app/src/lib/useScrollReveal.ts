import { useEffect } from 'react';

/** Observe async sections as they arrive; content stays visible without JS or with reduced motion. */
export function useScrollReveal(route: string) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const targets = new Set<Element>();
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('reveal-pending');
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.05 });
    const scan = () => document.querySelectorAll('.family-page > .panel, .family-story, .family-page .trip-card, .home-page > section').forEach((el) => {
      if (targets.has(el)) return;
      targets.add(el);
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('reveal-pending'); observer.observe(el);
      }
    });
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.getElementById('root')!, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); targets.forEach((el) => el.classList.remove('reveal-pending')); };
  }, [route]);
}
