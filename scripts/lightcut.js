const clips = [...document.querySelectorAll('.lightcut-media video')].map((video) => ({
  video,
  visible: false
}));
const clipMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function syncClip(clip) {
  if (clip.visible && !clipMotion.matches) {
    clip.video.muted = true;
    clip.video.play().catch(() => {});
  } else {
    clip.video.pause();
  }
}

if ('IntersectionObserver' in window) {
  const clipObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const clip = clips.find((item) => item.video === entry.target);
      clip.visible = entry.isIntersecting;
      syncClip(clip);
    });
  }, { threshold: 0.2 });
  clips.forEach((clip) => clipObserver.observe(clip.video));
} else {
  clips.forEach((clip) => { clip.visible = true; syncClip(clip); });
}

clipMotion.addEventListener('change', () => {
  clips.forEach(syncClip);
});
