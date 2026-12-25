/** Glides on the page, or jumps for people who have asked their device to reduce motion. */
export const scrollBehavior = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

export const scrollToTop = () => window.scrollTo({ top: 0, behavior: scrollBehavior() });
