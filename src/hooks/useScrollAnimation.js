import { useEffect, useRef } from 'react';

export const useScrollAnimation = (options = {}) => {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add('animate-in'); },
      { threshold: 0.1, ...options }
    );
    observer.observe(el);
    return () => observer.unobserve(el);
  }, []);
  return ref;
};

export default useScrollAnimation;
