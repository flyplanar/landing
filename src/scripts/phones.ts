/** The phone stands still while its screens change, one per text. Clips only play when they are seen. */
import { calmly, onCalmChange } from './calm.ts';

/** In two columns, the phones of a group stand on top of each other (Home.astro). */
const stacked = matchMedia('(min-width: 40rem) and (orientation: landscape)');

export function startPhones(): void {
  const refresh = startClips();
  for (const group of document.querySelectorAll<HTMLElement>('[data-group]')) {
    const legs = [...group.querySelectorAll<HTMLElement>('[data-leg]')];
    const phones = [...group.querySelectorAll<HTMLElement>('[data-phone]')];
    const show = (index: number) => {
      phones.forEach((phone, i) => {
        phone.classList.toggle('on', i <= index);
        phone.classList.toggle('top', i === index);
      });
      refresh();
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
}

/** Returns what plays the clips that are seen, and stops the others. */
function startClips(): () => void {
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (saving) return () => undefined;
  const clips = [...document.querySelectorAll<HTMLVideoElement>('video[data-clip]')];

  const refresh = () => {
    for (const clip of clips) {
      const seen = clip.classList.contains('seen') && (!stacked.matches || clip.closest('[data-phone]')!.classList.contains('top'));
      // Refused by some devices to save power: the still picture stays.
      if (seen && clip.src && !calmly()) clip.play().catch(() => undefined);
      else clip.pause();
    }
  };

  // Cloudflare Pages answers whole files only, and iPhones ask for videos piece by piece: the page
  // downloads each clip itself and plays it from memory.
  const load = async (clip: HTMLVideoElement) => {
    const url = clip.dataset.clip;
    if (!url) return;
    delete clip.dataset.clip;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      clip.src = URL.createObjectURL(await response.blob());
      clip.addEventListener('playing', () => clip.classList.add('playing'), { once: true });
      refresh();
    } catch {
      // Offline: the still picture stays.
    }
  };

  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting && !calmly()) {
      near.unobserve(entry.target);
      void load(entry.target as HTMLVideoElement);
    }
  }, { rootMargin: '120% 0px' });
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.classList.toggle('seen', isIntersecting);
    refresh();
  }, { threshold: 0.2 });
  for (const clip of clips) {
    near.observe(clip);
    seen.observe(clip);
  }

  stacked.addEventListener('change', refresh);
  onCalmChange(() => {
    refresh();
    // Observed again, the clips that were waiting for this are downloaded.
    for (const clip of clips) if (clip.dataset.clip) {
      near.unobserve(clip);
      near.observe(clip);
    }
  });
  return refresh;
}
