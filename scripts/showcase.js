const navLinks = [...document.querySelectorAll('.main-nav a')];
const sections = navLinks.map((link) => document.querySelector(link.getAttribute('href')));
let scrollScheduled = false;

function updateNavigation() {
  const marker = document.querySelector('.site-header').offsetHeight + 40;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) current = index;
  });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
    current = sections.length - 1;
  }
  navLinks.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  scrollScheduled = false;
}

window.addEventListener('scroll', () => {
  if (!scrollScheduled) {
    scrollScheduled = true;
    window.requestAnimationFrame(updateNavigation);
  }
}, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();

const hero = document.querySelector('.hero');
const heroVideo = hero.querySelector('.hero-background');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function playHeroVideo() {
  heroVideo.muted = true;
  heroVideo.play().catch(() => hero.classList.remove('has-video'));
}
heroVideo.addEventListener('playing', () => {
  hero.classList.add('has-video');
});
heroVideo.addEventListener('error', () => {
  hero.classList.remove('has-video');
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    heroVideo.pause();
    hero.classList.remove('has-video');
  } else playHeroVideo();
});
if (!reducedMotion.matches) playHeroVideo();
