/**
 * Binds the storyboard to the page. An element with data-shots="a b c" plays those shots while it
 * crosses the screen: a tall one from the moment its top reaches the top until its end, a short
 * one when it stands in the middle.
 */
import { mixShots, shot, type Shot, type ShotName } from '../scene/shots.ts';

interface Stop {
  at: number;
  shot: Shot;
}

export interface Timeline {
  measure(): void;
  /** The picture at a scroll position. When still, the nearest shot and nothing in between. */
  at(y: number, still: boolean): Shot;
}

export function createTimeline(elements: readonly HTMLElement[]): Timeline {
  let stops: Stop[] = [];

  return {
    measure() {
      const height = innerHeight;
      const screen = { width: innerWidth, height };
      const end = document.documentElement.scrollHeight - height;
      stops = elements.flatMap((element) => {
        const names = (element.dataset.shots ?? '').split(' ').filter(Boolean) as ShotName[];
        const top = element.getBoundingClientRect().top + scrollY;
        const tall = element.offsetHeight > height * 1.3 && names.length > 1;
        // The last one never gets to the middle: its shot is for the end of the page.
        const middle = Math.min(top + element.offsetHeight / 2 - height / 2, end);
        const [from, to] = tall ? [top, top + element.offsetHeight - height] : [middle, middle];
        return names.map((name, i) => ({ at: names.length > 1 ? from + ((to - from) * i) / (names.length - 1) : (from + to) / 2, shot: shot(name, screen) }));
      });
      stops.sort((a, b) => a.at - b.at);
    },
    at(y, still) {
      const next = stops.findIndex((stop) => stop.at > y);
      if (next === 0) return stops[0]!.shot;
      if (next < 0) return stops.at(-1)!.shot;
      const [a, b] = [stops[next - 1]!, stops[next]!];
      const t = (y - a.at) / (b.at - a.at);
      if (still) return t < 0.5 ? a.shot : b.shot;
      // Slower around each shot, without ever stopping.
      return mixShots(a.shot, b.shot, t + (t * t * (3 - 2 * t) - t) * 0.6);
    },
  };
}
