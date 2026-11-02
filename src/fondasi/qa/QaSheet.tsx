import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { useBrand } from "../brand/BrandProvider";
import { poppins } from "../brand/fonts";
import type { RegisteredVideo } from "../video";
import { VideoShell } from "../VideoShell";
import { qaTiles } from "./frames";

/** QA contact sheet canvas: 3 x 2 tiles of a 1080 x 1920 frame at scale 0.5. */
export const QA_SHEET_WIDTH = 1620;
export const QA_SHEET_HEIGHT = 1920;

const SCALE = 0.5;
const TILE_W = 1080 * SCALE;
const TILE_H = 1920 * SCALE;
const COLS = 3;

/**
 * One page of QA frames (qaTiles) rendered through `VideoShell qa`, each frozen
 * at its frame. Register it as a Composition as long as the video and render
 * with --frame=0: <Freeze> is clamped to durationInFrames, so a Still would
 * freeze every tile at frame 0.
 */
export const QaSheet: React.FC<{ video: RegisteredVideo; page: number }> = ({ video, page }) => {
  const { palette } = useBrand();
  const tiles = qaTiles(video.timeline, page);
  return (
    <AbsoluteFill style={{ backgroundColor: palette.thunder }}>
      {tiles.map((tile, i) => (
        <div
          key={tile.frame}
          style={{
            position: "absolute",
            left: (i % COLS) * TILE_W,
            top: Math.floor(i / COLS) * TILE_H,
            width: TILE_W,
            height: TILE_H,
            overflow: "hidden",
            outline: `3px solid ${palette.thunder}`,
            outlineOffset: -3,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 1080,
              height: 1920,
              transform: `scale(${SCALE})`,
              transformOrigin: "0 0",
            }}
          >
            <Freeze frame={tile.frame}>
              <VideoShell video={video} qa />
            </Freeze>
          </div>
          <div
            style={{
              position: "absolute",
              left: 16,
              bottom: 16,
              background: palette.thunder,
              color: palette.mintCream,
              fontFamily: poppins,
              fontWeight: 700,
              fontSize: 30,
              padding: "6px 18px",
              borderRadius: 999,
              whiteSpace: "nowrap",
            }}
          >
            {tile.label}
          </div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
