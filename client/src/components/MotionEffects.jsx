import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function MotionEffects() {
  const location = useLocation();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setTimeout(() => {
      const elements = document.querySelectorAll('main section:not(.hero), .content-card, .event-card, .giving-card, .value-card, .member-panel, .member-give, .member-history');
      elements.forEach((element, index) => {
        element.classList.add('motion-reveal');
        element.style.setProperty('--reveal-delay', `${Math.min(index % 3, 2) * 80}ms`);
      });
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('motion-reveal--visible'); observer.unobserve(entry.target); }
      }), { threshold: 0.12, rootMargin: '0px 0px -45px' });
      elements.forEach(element => observer.observe(element));
      window.__pentecostMotionObserver = observer;
    }, 60);
    return () => { window.clearTimeout(timer); window.__pentecostMotionObserver?.disconnect(); };
  }, [location.pathname]);
  return null;
}
