import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { getSeri } from "../../brand/jokoding/seri";
import { MusicBed } from "./audio/MusicBed";
import { VoTrack } from "./audio/VoTrack";
import { useBrand } from "./brand/BrandProvider";
import { CtaEnd } from "./brand/CtaEnd";
import { Logo } from "./brand/Logo";
import { SeriChip } from "./brand/SeriChip";
import { HeadlineCaption } from "./caption/HeadlineCaption";
import { Subtitle } from "./caption/Subtitle";
import { QaOverlay } from "./layout/QaOverlay";
import { TimelineProvider } from "./timeline/TimelineProvider";
import type { RegisteredVideo } from "./video";

/**
 * One finished video frame: the owner's Scenes plus everything Fondasi adds on
 * top (caption, Seri chip, logo, CTA, QA overlay) and the audio. Expects a
 * BrandProvider above it (Root wraps every composition).
 */
export const VideoShell: React.FC<{ video: RegisteredVideo; qa?: boolean }> = ({ video, qa = false }) => {
  const { fps } = useVideoConfig();
  const { palette } = useBrand();
  const { timeline, Scenes, background, caption, captionBox } = video;
  const chip = getSeri(timeline.seri).chip;
  const ctaStart = Math.round(((timeline.durationMs - timeline.tailMs) / 1000) * fps);

  return (
    <TimelineProvider timeline={timeline} qa={qa}>
      <AbsoluteFill style={{ backgroundColor: background === "dark" ? palette.thunder : palette.mintCream }}>
        <Scenes />
        {caption === "headline" ? <HeadlineCaption background={background} box={captionBox} /> : <Subtitle />}
        {chip ? <SeriChip text={chip} /> : null}
        <Logo variant={background === "dark" ? "light" : "color"} />
        {timeline.cta ? <CtaEnd startFrame={ctaStart} /> : null}
        {qa ? <QaOverlay /> : null}
        {qa ? null : (
          <>
            <VoTrack />
            <MusicBed />
          </>
        )}
      </AbsoluteFill>
    </TimelineProvider>
  );
};
