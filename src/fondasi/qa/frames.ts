import type { Timeline } from "../schema";
import { videoDurationInFrames } from "../video";

/** Sorted, unique frames worth inspecting: line starts, keywords, line midpoints, CTA. */
export function qaFrames(t: Timeline): number[] {
  const mss: number[] = [];
  for (const line of t.lines) {
    mss.push(line.startMs + 300, line.startMs + line.durMs / 2);
    for (const w of line.words) if (w.keyword) mss.push(w.startMs);
  }
  mss.push(t.durationMs - 1000);
  const total = videoDurationInFrames(t);
  const frames = mss.map((ms) =>
    Math.min(total - 1, Math.max(0, Math.round((ms / 1000) * t.fps))),
  );
  return [...new Set(frames)].sort((a, b) => a - b);
}

export function qaPages(frames: number[], perPage = 6): number[][] {
  const pages: number[][] = [];
  for (let i = 0; i < frames.length; i += perPage) pages.push(frames.slice(i, i + perPage));
  return pages;
}

export type QaTile = { frame: number; label: string };

/** Frames of one QA sheet page, each labelled `t=<s>s · baris <id>` (gaps and tail count as the last started line). */
export function qaTiles(t: Timeline, page: number): QaTile[] {
  const pages = qaPages(qaFrames(t));
  const frames = pages[page];
  if (!frames) {
    throw new Error(`Halaman QA ${page} tidak ada (ada ${pages.length} halaman: 0–${pages.length - 1})`);
  }
  return frames.map((frame) => {
    const ms = (frame / t.fps) * 1000;
    const line = t.lines.filter((l) => l.startMs <= ms).at(-1) ?? t.lines[0];
    return { frame, label: `t=${(frame / t.fps).toFixed(2)}s · baris ${line.id}` };
  });
}
