import type React from "react";
import type { Timeline } from "./schema";

/** One video in the generated registry (src/videos.generated.ts). */
export type RegisteredVideo = {
  slug: string;
  timeline: Timeline;
  Scenes: React.FC;
  background: "light" | "dark";
  /** Caption Kata style: "pill" (Brand Kit default, bottom band) or "headline" (big text top-left). */
  caption: "pill" | "headline";
  /** Optional box for the headline caption (default HEADLINE_CAPTION_BOX). */
  captionBox?: { x: number; y: number; w: number };
};

/** Composition length of a video: its timeline duration rounded up to whole frames. */
export function videoDurationInFrames(timeline: Timeline): number {
  return Math.ceil((timeline.durationMs / 1000) * timeline.fps);
}
