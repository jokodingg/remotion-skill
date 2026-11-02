import { describe, expect, it } from "vitest";
import { videoDurationInFrames } from "../../src/fondasi/video";
import { mkLine, mkTimeline, w } from "./helpers";

describe("videoDurationInFrames", () => {
  it("rounds the timeline duration up to whole frames at the timeline fps", () => {
    const line = mkLine("01", 0, 1000, [w("a", 0, 500)]);
    expect(videoDurationInFrames(mkTimeline([line], 11831))).toBe(710); // 709.86 → 710
    expect(videoDurationInFrames(mkTimeline([line], 2000))).toBe(120);
  });
});
