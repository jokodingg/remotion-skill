import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandProvider";
import { poppins } from "../brand/fonts";
import { normalizeWord } from "../timeline/normalize";
import { useTimeline } from "../timeline/TimelineProvider";
import { activeChunk } from "./active";

/** Box left of the logo (logo x 810–1020, y 262–382). Two lines fit above y 410. */
export const HEADLINE_CAPTION_BOX = { x: 60, y: 268, w: 730 } as const;
const BIG = 58;
const SMALL = 48;
const SMALL_ABOVE_CHARS = 30;
const RISE_MS = 140;
const MARKER_MS = 160;
const INACTIVE_OPACITY = 0.22;

/**
 * Caption Kata as a headline at the top left, for videos whose bottom area holds
 * a mascot or footage. Same chunks and timing as `Subtitle`; words rise in as they
 * are spoken, unspoken words stay faint, Kata Kunci get a Kuning marker, and
 * "jokoding" is green. Picked per video with `export const caption = "headline"`;
 * a video may move it with `export const captionBox = { x, y, w }`.
 */
export const HeadlineCaption: React.FC<{ background: "light" | "dark"; box?: { x: number; y: number; w: number } }> = ({
  background,
  box = HEADLINE_CAPTION_BOX,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = useTimeline();
  const { palette } = useBrand();
  const ms = (frame / fps) * 1000;

  const active = activeChunk(timeline, ms);
  if (!active) return null;
  const { chunk } = active;
  const chars = chunk.words.reduce((n, w) => n + w.text.length + 1, 0);
  const fontSize = chars > SMALL_ABOVE_CHARS ? SMALL : BIG;
  const dark = background === "dark";
  const text = dark ? palette.mintCream : palette.thunder;
  const brandWord = dark ? palette.hijauTerang : palette.lawnGreen;

  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        fontFamily: poppins,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.18,
        letterSpacing: -0.5,
      }}
    >
      {chunk.words.map((word, i) => {
        const t = ms - word.startMs;
        const spoken = t >= 0;
        const rise = interpolate(t, [0, RISE_MS], [14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const marker = word.keyword
          ? interpolate(t, [0, MARKER_MS], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
          : 0;
        const isBrand = normalizeWord(word.text) === "jokoding";
        return (
          <React.Fragment key={i}>
            {i > 0 ? " " : null}
            <span
              style={{
                position: "relative",
                display: "inline-block",
                color: isBrand ? brandWord : text,
                opacity: spoken ? 1 : INACTIVE_OPACITY,
                transform: `translateY(${spoken ? rise : 0}px)`,
              }}
            >
              {word.keyword ? (
                <span
                  style={{
                    position: "absolute",
                    left: -6,
                    right: -6,
                    top: "52%",
                    bottom: "4%",
                    borderRadius: 8,
                    background: palette.kuning,
                    transformOrigin: "left center",
                    transform: `scaleX(${marker})`,
                    zIndex: -1,
                  }}
                />
              ) : null}
              <span style={{ position: "relative" }}>{word.text}</span>
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
};
