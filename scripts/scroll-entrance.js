const revealElements = [...document.querySelectorAll('[data-scroll-reveal]')];
const revealMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && !revealMotion.matches) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('reveal-pending');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });

  revealElements.forEach((element) => {
    // Leave content already on screen visible when the page opens.
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add('reveal-pending');
    revealObserver.observe(element);
  });

  revealMotion.addEventListener('change', () => {
    if (!revealMotion.matches) return;
    revealObserver.disconnect();
    revealElements.forEach((element) => element.classList.remove('reveal-pending'));
  });
}
