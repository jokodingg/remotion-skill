import React from "react";
import { AbsoluteFill, Composition, Folder, Still } from "remotion";
import { JOKODING } from "../brand/jokoding/brand";
import { ArchetypeGallery, archetypeGalleryFrames } from "./archetypes/ArchetypeGallery";
import { BrandProvider } from "./fondasi/brand/BrandProvider";
import { QA_SHEET_HEIGHT, QA_SHEET_WIDTH, QaSheet } from "./fondasi/qa/QaSheet";
import { videoDurationInFrames, type RegisteredVideo } from "./fondasi/video";
import { VideoShell } from "./fondasi/VideoShell";
import { JoksCompare } from "./library/joks/JoksCompare";
import { LibraryGallery } from "./library/LibraryGallery";
import { VIDEOS } from "./videos.generated";

const MINT_CREAM = "#F9FDF7";

const Smoke: React.FC = () => <AbsoluteFill style={{ backgroundColor: MINT_CREAM }} />;

const JoksCompareStill: React.FC = () => (
  <BrandProvider brand={JOKODING}>
    <JoksCompare />
  </BrandProvider>
);

const LibraryGalleryStill: React.FC = () => (
  <BrandProvider brand={JOKODING}>
    <LibraryGallery />
  </BrandProvider>
);

const ArchetypeGalleryStill: React.FC = () => (
  <BrandProvider brand={JOKODING}>
    <ArchetypeGallery />
  </BrandProvider>
);

const FPS = 60;

type QaProps = { page: number };

/** Composition components per registered video, built once so they keep a stable identity. */
function videoComponents(video: RegisteredVideo) {
  const Video: React.FC = () => (
    <BrandProvider brand={JOKODING}>
      <VideoShell video={video} />
    </BrandProvider>
  );
  const Qa: React.FC<QaProps> = ({ page }) => (
    <BrandProvider brand={JOKODING}>
      <QaSheet video={video} page={page} />
    </BrandProvider>
  );
  return { video, Video, Qa };
}

const REGISTERED = VIDEOS.map(videoComponents);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="v-smoke" component={Smoke} width={1080} height={1920} fps={60} durationInFrames={60} />
    {REGISTERED.map(({ video, Video, Qa }) => (
      <React.Fragment key={video.slug}>
        <Composition
          id={`v-${video.slug}`}
          component={Video}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={videoDurationInFrames(video.timeline)}
        />
        {/* A Composition, not a Still: QA tiles <Freeze> at video frames, which must lie inside durationInFrames. Render with --frame=0. */}
        <Composition
          id={`v-${video.slug}-qa`}
          component={Qa}
          width={QA_SHEET_WIDTH}
          height={QA_SHEET_HEIGHT}
          fps={FPS}
          durationInFrames={videoDurationInFrames(video.timeline)}
          defaultProps={{ page: 0 } satisfies QaProps}
        />
      </React.Fragment>
    ))}
    <Folder name="Library">
      <Still id="JoksCompare" width={1860} height={1440} component={JoksCompareStill} />
      <Still id="LibraryGallery" width={2160} height={3840} component={LibraryGalleryStill} />
    </Folder>
    <Folder name="Galeri">
      {/* A Composition, not a Still: tiles <Freeze> at timeline frames, which must lie inside durationInFrames. */}
      <Composition
        id="ArchetypeGallery"
        width={3240}
        height={3840}
        fps={FPS}
        durationInFrames={archetypeGalleryFrames(FPS)}
        component={ArchetypeGalleryStill}
      />
    </Folder>
  </>
);
