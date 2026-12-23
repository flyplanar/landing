/** The phone stands still while its screens change, one per text. Clips only play when they are seen. */
import { calmly } from './calm.ts';

export function startPhones(): void {
  for (const group of document.querySelectorAll<HTMLElement>('[data-group]')) {
    const legs = [...group.querySelectorAll<HTMLElement>('[data-leg]')];
    const phones = [...group.querySelectorAll<HTMLElement>('[data-phone]')];
    const show = (index: number) => {
      phones.forEach((phone, i) => {
        phone.classList.toggle('on', i <= index);
        phone.classList.toggle('top', i === index);
      });
    };
    show(0);
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) show(legs.indexOf(entry.target as HTMLElement));
      },
      { rootMargin: '-50% 0px -50% 0px' },
    );
    for (const leg of legs) watcher.observe(leg);
  }
  startClips();
}

function startClips(): void {
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (saving) return;
  const clips = [...document.querySelectorAll<HTMLVideoElement>('video[data-clip]')];

  // Cloudflare Pages answers whole files only, and iPhones ask for videos piece by piece: the page
  // downloads each clip itself and plays it from memory.
  const load = async (clip: HTMLVideoElement) => {
    const url = clip.dataset.clip;
    if (!url || clip.src) return;
    delete clip.dataset.clip;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      clip.src = URL.createObjectURL(await response.blob());
      clip.addEventListener('playing', () => clip.classList.add('playing'), { once: true });
      if (clip.classList.contains('seen')) await clip.play();
    } catch {
      // The still picture stays: offline, or autoplay refused to save power.
    }
  };

  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting && !calmly()) {
      near.unobserve(entry.target);
      void load(entry.target as HTMLVideoElement);
    }
  }, { rootMargin: '120% 0px' });
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const clip = target as HTMLVideoElement;
      clip.classList.toggle('seen', isIntersecting);
      if (isIntersecting && clip.src && !calmly()) clip.play().catch(() => undefined);
      else clip.pause();
    }
  }, { threshold: 0.2 });
  for (const clip of clips) {
    near.observe(clip);
    seen.observe(clip);
  }
}
