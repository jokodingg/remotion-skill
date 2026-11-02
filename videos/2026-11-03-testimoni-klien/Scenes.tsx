import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";
import { blinkAt, BORDER, clamp, float, kick, Sparks, useLineFrames, useSpringAt, wiggle } from "../../src/archetypes/parts";
import { useBrand } from "../../src/fondasi/brand/BrandProvider";
import { poppins } from "../../src/fondasi/brand/fonts";
import type { JoksExpression } from "../../src/fondasi/expression";
import { Pop } from "../../src/fondasi/motion/Pop";
import { SceneExit } from "../../src/fondasi/motion/SceneExit";
import { LineTransition } from "../../src/fondasi/motion/transitions";
import { useAtWord, useTalk, useTimeline } from "../../src/fondasi/timeline/TimelineProvider";
import { Joks } from "../../src/library/joks/Joks";
import { lerpPose, POSES } from "../../src/library/joks/poses";
import { GradCap } from "../../src/library/props/GradCap";
import { STYLE } from "../../src/library/style";
import {
  siArduino,
  siEspressif,
  siFlask,
  siFlutter,
  siLaravel,
  siMysql,
  siN8n,
  siNextdotjs,
  siPython,
  siRaspberrypi,
  siReact,
  siSupabase,
  siTensorflow,
  siYolo,
  type SimpleIcon,
} from "simple-icons";

/**
 * Iklan testimoni klien. Gaya maskot-penunjuk: Joks besar di kanan bawah
 * (dicerminkan supaya menunjuk ke kiri atas), Caption Kata sebagai judul di
 * kiri atas, kartu chat klien + footage proyek di tengah.
 */
export const background: "light" | "dark" = "light";
export const caption: "pill" | "headline" = "headline";

const SLUG = "2026-11-03-testimoni-klien";
/** Warm plain paper, as in the owner's reference video (not a Brand Kit token; this ad only). */
const KREM = "#EFEBE3";
const asset = (file: string) => staticFile(`videos/${SLUG}/assets/${file}`);

/** Native pixel sizes of the screenshots, so highlight boxes can use image coordinates. */
const CHAT = {
  "chat-1.jpg": { w: 1284, h: 532 },
  "chat-2.jpg": { w: 1126, h: 709 },
  "chat-3.jpg": { w: 1600, h: 713 },
} as const;
type ChatFile = keyof typeof CHAT;

/** Joks: mirrored, bottom right, inside x ≤ 960 (rail) with the face above y 1500. */
const JOKS = { left: 490, top: 1085, w: 470 } as const;
/** Pointing pose with the hand pushed well out past the head, so the gesture reads at phone size. */
const NUNJUK_JAUH = { ...POSES.nunjuk, tilt: 8, rightHand: { x: 1010, y: 90, r: 42, point: true } };
const POSE_FRAMES = 10;

// ── shared pieces ──────────────────────────────────────────────────────────

const useCard = () => {
  const { palette: C } = useBrand();
  return (radius = 28): React.CSSProperties => ({
    position: "relative",
    border: `${BORDER}px solid ${C.thunder}`,
    borderRadius: radius,
    boxShadow: `${STYLE.hardShadow} ${C.thunder}`,
    overflow: "hidden",
    boxSizing: "border-box",
    background: C.thunder,
  });
};

/** Absolute slot with an entrance pop and a resting tilt. */
const Slot: React.FC<{ x: number; y: number; at: number; rotate?: number; bump?: number; children: React.ReactNode }> = ({
  x,
  y,
  at,
  rotate = 0,
  bump = 0,
  children,
}) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rotate}deg) scale(${1 + bump * 0.06})` }}>
    <Pop at={at}>{children}</Pop>
  </div>
);

/** Kuning box drawn over part of a screenshot, given in the image's own pixels. */
const Highlight: React.FC<{ at: number; scale: number; rect: { x: number; y: number; w: number; h: number } }> = ({ at, scale, rect }) => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const p = useSpringAt(at, "bouncy");
  if (frame < at) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x * scale - 8,
        top: rect.y * scale - 6,
        width: rect.w * scale + 16,
        height: rect.h * scale + 12,
        border: `7px solid ${C.kuning}`,
        borderRadius: 16,
        boxShadow: `0 0 0 4px ${C.thunder}`,
        opacity: Math.min(1, p),
        transform: `scale(${0.9 + 0.1 * p}) rotate(${wiggle(frame, at, 2, 24)}deg)`,
      }}
    />
  );
};

const ChatCard: React.FC<{
  file: ChatFile;
  width: number;
  highlights?: { at: number; rect: { x: number; y: number; w: number; h: number } }[];
}> = ({ file, width, highlights = [] }) => {
  const card = useCard();
  const { w, h } = CHAT[file];
  const s = (width - BORDER * 2) / w;
  return (
    <div style={{ ...card(), width, height: h * s + BORDER * 2 }}>
      <Img src={asset(file)} style={{ width: w * s, height: h * s, display: "block" }} />
      {highlights.map((hl, i) => (
        <Highlight key={i} at={hl.at} scale={s} rect={hl.rect} />
      ))}
    </div>
  );
};

/** Small label pill stuck on a footage card. */
const Tag: React.FC<{ text: string }> = ({ text }) => {
  const { palette: C } = useBrand();
  return (
    <div
      style={{
        display: "inline-block",
        padding: "8px 22px",
        borderRadius: 999,
        background: C.kuning,
        border: `6px solid ${C.thunder}`,
        fontFamily: poppins,
        fontWeight: 800,
        fontSize: 36,
        color: C.thunder,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

/** Footage clip in a card. `cuts` lists [fromFrame, sourceSeconds] segments, absolute frames. */
const FootageCard: React.FC<{
  file: string;
  width: number;
  height: number;
  cuts: [number, number][];
  until: number;
  objectPosition?: string;
  zoom?: number;
}> = ({ file, width, height, cuts, until, objectPosition = "50% 50%", zoom = 1 }) => {
  const card = useCard();
  const { fps } = useVideoConfig();
  return (
    <div style={{ ...card(24), width, height }}>
      {cuts.map(([from, srcSec], i) => {
        const to = i + 1 < cuts.length ? cuts[i + 1][0] : until;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} layout="none">
            <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom})` }}>
              <Video
                src={asset(file)}
                muted
                trimBefore={Math.round(srcSec * fps)}
                objectFit="cover"
                style={{ width: "100%", height: "100%", objectPosition }}
              />
            </div>
          </Sequence>
        );
      })}
    </div>
  );
};

/** Phone bezel with a tall screenshot scrolling inside. */
const PhoneScroll: React.FC<{ file: string; width: number; height: number; from: number; to: number; nativeW: number; nativeH: number }> = ({
  file,
  width,
  height,
  from,
  to,
  nativeW,
  nativeH,
}) => {
  const frame = useCurrentFrame();
  const card = useCard();
  const inner = width - BORDER * 2 - 16;
  const imgH = (inner / nativeW) * nativeH;
  const travel = Math.max(0, imgH - (height - BORDER * 2 - 16));
  const y = interpolate(frame, [from, to], [0, -travel], clamp);
  return (
    <div style={{ ...card(44), width, height, padding: 8 }}>
      <div style={{ width: inner, height: height - BORDER * 2 - 16, overflow: "hidden", borderRadius: 30 }}>
        <Img src={asset(file)} style={{ width: inner, height: imgH, transform: `translateY(${y}px)` }} />
      </div>
    </div>
  );
};

/** Container holding the content: warm paper card over the blurred footage. Caption and logo sit on it. */
const PANEL = { x: 36, y: 150, w: 1008, h: 1336 } as const;
const GRID = 84;

/** Moving green gradient grid behind the container. */
const GridBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const shift = (frame * 0.8) % GRID;
  const hue = Math.sin(frame / 90) * 8;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(${160 + hue}deg, ${C.hijauTerang} 0%, ${C.lawnGreen} 45%, ${C.hijauTua} 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.16) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.16) 2px, transparent 2px)",
          backgroundSize: `${GRID}px ${GRID}px`,
          backgroundPosition: `${shift}px ${shift}px`,
        }}
      />
      {/* soft light sweeping across the grid */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${50 + Math.sin(frame / 70) * 30}% ${30 + Math.cos(frame / 85) * 20}%, rgba(185,255,122,0.35) 0%, rgba(185,255,122,0) 45%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const PanelBackdrop: React.FC = () => {
  const card = useCard();
  const { palette: C } = useBrand();
  return (
    <AbsoluteFill>
      <GridBackdrop />
      <div style={{ ...card(48), position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, background: KREM }} />
      <div
        style={{
          position: "absolute",
          left: 84,
          right: 84,
          top: 194,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "ui-monospace, Menlo, monospace",
          fontSize: 26,
          letterSpacing: 1,
          color: C.thunder,
          opacity: 0.45,
        }}
      >
        <span>// testimoni · klien jokoding</span>
        <span>2026</span>
      </div>
    </AbsoluteFill>
  );
};

/** Brand logo from Simple Icons in its own colour, on a white sticker tile. */
const LogoTile: React.FC<{ icon: SimpleIcon; size?: number }> = ({ icon, size = 124 }) => {
  const card = useCard();
  return (
    <div
      style={{
        ...card(28),
        width: size,
        height: size,
        background: "#FFFFFF",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} role="img" aria-label={icon.title}>
        <path d={icon.path} fill={`#${icon.hex}`} />
      </svg>
    </div>
  );
};

// ── Joks host (persistent across lines) ────────────────────────────────────

const JoksHost: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = useTimeline();
  const ctaStart = Math.round(((timeline.durationMs - timeline.tailMs) / 1000) * fps);

  const l2 = useLineFrames("02").start;
  const sidang = useAtWord("02", "sidang");
  const semoga = useAtWord("02", "Semoga");
  const web = useAtWord("05", "web,");
  const mobile = useAtWord("05", "mobile,");
  const aplikasi = useAtWord("05", "aplikasi,");
  const iot = useAtWord("05", "IoT,");
  const l3 = useLineFrames("03").start;
  const detail = useAtWord("03", "detail");
  const meyakinkan = useAtWord("03", "meyakinkan");
  const l4 = useLineFrames("04").start;
  const arigatoo = useAtWord("04", "Arigatoo");
  const l5 = useLineFrames("05").start;
  const l6 = useLineFrames("06").start;
  const konsultasi = useAtWord("06", "konsultasi");

  const schedule: [number, JoksExpression][] = [
    [0, "halo"],
    [l2, "nunjuk"],
    [l3, "bingung"],
    [detail, "kaget"],
    [meyakinkan, "jempol"],
    [l4, "senang"],
    [l5, "nunjuk"],
    [l6, "senang"],
    [konsultasi, "jempol"],
  ];
  let idx = 0;
  for (let i = 0; i < schedule.length; i++) if (frame >= schedule[i][0]) idx = i;
  const [at, expr] = schedule[idx];
  const prevExpr = schedule[Math.max(0, idx - 1)][1];
  const t = interpolate(frame, [at, at + POSE_FRAMES], [0, 1], clamp);
  const poseOf = (e: JoksExpression) => (e === "nunjuk" ? NUNJUK_JAUH : POSES[e]);
  const base = lerpPose(poseOf(prevExpr), poseOf(expr), t);
  // jab the pointing hand on the beats of the lines where Joks points
  const jab = kick(frame, sidang, 18) + kick(frame, semoga, 18) + kick(frame, web, 16) + kick(frame, mobile, 16) + kick(frame, aplikasi, 16) + kick(frame, iot, 16);
  const pose = expr === "nunjuk" ? { ...base, rightHand: { ...base.rightHand, x: base.rightHand.x + jab * 60, y: base.rightHand.y - jab * 50 } } : base;

  const talk =
    useTalk("01") + useTalk("02") + useTalk("03") + useTalk("04") + useTalk("05") + useTalk("06");
  const enter = useSpringAt(-40, "bouncy"); // on screen at frame 0 (cover)
  const exit = useSpringAt(timeline.cta ? ctaStart : 1e9, "snappy");
  const hop = kick(frame, detail, 20) + kick(frame, meyakinkan, 24) + kick(frame, konsultasi, 24);
  const tilt = wiggle(frame, arigatoo, 7, 50);

  const y = (1 - enter) * 620 + exit * 760 - hop * 40 + float(frame, 2, 6);
  return (
    <div
      style={{
        position: "absolute",
        left: JOKS.left,
        top: JOKS.top,
        transform: `translateY(${y}px) rotate(${tilt}deg) scaleX(-1)`,
        transformOrigin: "50% 100%",
      }}
    >
      <Joks expression={expr} pose={pose} talk={talk} blink={blinkAt(frame, 3)} width={JOKS.w} seed={3} />
    </div>
  );
};

// ── lines ──────────────────────────────────────────────────────────────────

/** 01 — "Begini nih testimoni…": cover. Product sneak peek, fully on screen from frame 0. */
const L01: React.FC = () => {
  const frame = useCurrentFrame();
  const { end } = useLineFrames("01");
  const testimoni = useAtWord("01", "testimoni");
  const client = useAtWord("01", "client");
  const jokoding = useAtWord("01", "jokoding.");
  const card = useCard();
  const SETTLED = -40; // already popped at frame 0, so the first frame works as the cover
  const push = interpolate(frame, [0, end], [1, 1.05], clamp);
  return (
    <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "40% 45%" }}>
      <Slot x={80} y={440} at={SETTLED} rotate={-4 + float(frame, 1, 0.8)} bump={kick(frame, testimoni, 22)}>
        <FootageCard file="trashbin.mp4" width={420} height={560} cuts={[[0, 3.2]]} until={end + 60} objectPosition="50% 0%" />
      </Slot>
      <Slot x={56} y={406} at={SETTLED} rotate={-8}>
        <Tag text="Smart trash bin" />
      </Slot>
      <Slot x={545} y={430} at={SETTLED} rotate={5 + float(frame, 2, 0.8)} bump={kick(frame, client, 22)}>
        <PhoneScroll file="hoax-4.png" width={300} height={500} from={0} to={end} nativeW={1191} nativeH={2576} />
      </Slot>
      <Slot x={600} y={396} at={SETTLED} rotate={6}>
        <Tag text="Bot cek hoaks" />
      </Slot>
      <Slot x={90} y={1035} at={SETTLED} rotate={2 + float(frame, 3, 0.8)} bump={kick(frame, jokoding, 22)}>
        <FootageCard file="sawit.mp4" width={380} height={214} cuts={[[0, 6]]} until={end + 60} />
      </Slot>
      <Slot x={66} y={1004} at={SETTLED} rotate={-5}>
        <Tag text="Kamera IoT" />
      </Slot>
      <Slot x={560} y={890} at={SETTLED} rotate={-7 + float(frame, 4, 1)}>
        <div style={{ ...card(18), width: 200, height: 200, background: "#FFFFFF", padding: 8 }}>
          <Img src={asset("esp32.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
        </div>
      </Slot>
      <Sparks at={jokoding} cx={760} cy={700} r={120} />
    </AbsoluteFill>
  );
};

/** 02 — client 1 ("besok aku sidang") + hoax-checker bot. */
const L02: React.FC = () => {
  const frame = useCurrentFrame();
  const { start, end } = useLineFrames("02");
  const besok = useAtWord("02", "besok");
  const sidang = useAtWord("02", "sidang");
  const semoga = useAtWord("02", "Semoga");
  const bump = kick(frame, semoga, 24);
  return (
    <AbsoluteFill>
      <Slot x={70} y={440} at={start + 4} rotate={-1} bump={bump}>
        <ChatCard file="chat-1.jpg" width={890} highlights={[{ at: sidang, rect: { x: 200, y: 175, w: 250, h: 66 } }]} />
      </Slot>
      <Sparks at={semoga} cx={850} cy={470} r={50} />
      <Slot x={90} y={900} at={besok} rotate={-3}>
        <PhoneScroll file="hoax-1.png" width={380} height={570} from={besok} to={end} nativeW={1191} nativeH={2576} />
      </Slot>
      <Slot x={60} y={862} at={besok + 6} rotate={-6}>
        <Tag text="Bot cek hoaks" />
      </Slot>
    </AbsoluteFill>
  );
};

/** 03 — client 2 ("ditanyain bget… bisa jawab") + smart trash bin footage. */
const L03: React.FC = () => {
  const frame = useCurrentFrame();
  const { start, end } = useLineFrames("03");
  const bilang = useAtWord("03", "bilang");
  const ditanyain = useAtWord("03", "ditanyain");
  const meyakinkan = useAtWord("03", "meyakinkan.");
  const untungnya = useAtWord("03", "untungnya");
  const bump = kick(frame, meyakinkan, 24);
  return (
    <AbsoluteFill>
      <Slot x={90} y={430} at={start + 4} rotate={1} bump={bump}>
        <ChatCard
          file="chat-2.jpg"
          width={870}
          highlights={[
            { at: ditanyain, rect: { x: 40, y: 290, w: 740, h: 62 } },
            { at: untungnya, rect: { x: 40, y: 405, w: 870, h: 128 } },
          ]}
        />
      </Slot>
      <Sparks at={meyakinkan} cx={880} cy={760} r={60} />
      <Slot x={80} y={1040} at={bilang} rotate={-2}>
        <FootageCard
          file="trashbin.mp4"
          width={430}
          height={430}
          cuts={[
            [bilang, 12.4],
            [untungnya, 27.6],
          ]}
          until={end}
          objectPosition="50% 38%"
        />
      </Slot>
      <Slot x={60} y={1006} at={bilang + 6} rotate={-5}>
        <Tag text="Smart trash bin" />
      </Slot>
    </AbsoluteFill>
  );
};

/** 04 — client 3 ("tinggal nunggu wisuda", "Arigatoo") + IoT camera footage. */
const L04: React.FC = () => {
  const frame = useCurrentFrame();
  const { start, end } = useLineFrames("04");
  const tinggal = useAtWord("04", "tinggal");
  const wisuda = useAtWord("04", "wisuda.");
  const arigatoo = useAtWord("04", "Arigatoo");
  const zoom = interpolate(frame, [start, end], [1.0, 1.14], clamp);
  return (
    <AbsoluteFill>
      <Slot x={90} y={440} at={start + 4} rotate={-1} bump={kick(frame, arigatoo, 26)}>
        <ChatCard
          file="chat-3.jpg"
          width={870}
          highlights={[
            { at: wisuda, rect: { x: 100, y: 112, w: 900, h: 156 } },
            { at: arigatoo, rect: { x: 95, y: 355, w: 560, h: 85 } },
          ]}
        />
      </Slot>
      <Sparks at={wisuda} cx={880} cy={500} r={50} />
      <Slot x={80} y={880} at={tinggal} rotate={2}>
        <FootageCard file="sawit.mp4" width={560} height={315} cuts={[[tinggal, 4]]} until={end} zoom={zoom} />
      </Slot>
      <Slot x={60} y={850} at={tinggal + 6} rotate={-4}>
        <Tag text="Kamera IoT" />
      </Slot>
    </AbsoluteFill>
  );
};

/** 05 — "Project… udah banyak loh, ada web, mobile, aplikasi, IoT, dan masih banyak lagi!" — tech stack logos. */
const L05: React.FC = () => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const card = useCard();
  const { start } = useLineFrames("05");
  const kerjain = useAtWord("05", "kerjain");
  const banyak = useAtWord("05", "banyak");
  const loh = useAtWord("05", "loh,");
  const web = useAtWord("05", "web,");
  const mobile = useAtWord("05", "mobile,");
  const aplikasi = useAtWord("05", "aplikasi,");
  const iot = useAtWord("05", "IoT,");
  const masih = useAtWord("05", "masih");
  const lagi = useAtWord("05", "lagi!");

  const thumbs: { file: string; x: number; y: number; r: number; at: number }[] = [
    { file: "hoax-1.png", x: 110, y: 470, r: -8, at: start + 8 },
    { file: "trashbin-poster.jpg", x: 390, y: 450, r: 5, at: kerjain },
    { file: "esp32.jpg", x: 640, y: 500, r: -4, at: banyak },
    { file: "sawit-poster.jpg", x: 290, y: 740, r: 3, at: loh },
  ];
  const TILE = 124;
  const GAP = 16;
  const groups: { label: string; icons: SimpleIcon[]; x: number; y: number; at: number }[] = [
    { label: "Web", icons: [siReact, siNextdotjs, siLaravel], x: 70, y: 440, at: web },
    { label: "Mobile", icons: [siFlutter], x: 560, y: 440, at: mobile },
    { label: "Aplikasi", icons: [siPython, siFlask, siN8n], x: 70, y: 690, at: aplikasi },
    { label: "IoT", icons: [siArduino, siEspressif, siRaspberrypi], x: 520, y: 690, at: iot },
  ];
  const extra: { icon: SimpleIcon; x: number; y: number; r: number }[] = [
    { icon: siTensorflow, x: 90, y: 950, r: -8 },
    { icon: siYolo, x: 270, y: 975, r: 6 },
    { icon: siMysql, x: 450, y: 945, r: -4 },
    { icon: siSupabase, x: 630, y: 970, r: 7 },
  ];

  return (
    <AbsoluteFill>
      <SceneExit at={web - 8} kind="scale-down">
        <AbsoluteFill>
          {thumbs.map((th) => (
            <Slot key={th.file} x={th.x} y={th.y} at={th.at} rotate={th.r + float(frame, th.x, 1.5)} bump={kick(frame, banyak, 22)}>
              <div style={{ ...card(18), width: 300, height: 300, background: "#FFFFFF", padding: 10 }}>
                <Img src={asset(th.file)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%", borderRadius: 8 }} />
              </div>
            </Slot>
          ))}
        </AbsoluteFill>
      </SceneExit>
      {groups.map((g) => (
        <React.Fragment key={g.label}>
          <Slot x={g.x} y={g.y} at={g.at} rotate={-2}>
            <div
              style={{
                display: "inline-block",
                padding: "6px 22px",
                borderRadius: 999,
                background: C.thunder,
                color: KREM,
                fontFamily: poppins,
                fontWeight: 800,
                fontSize: 38,
              }}
            >
              {g.label}
            </div>
          </Slot>
          {g.icons.map((icon, i) => (
            <Slot key={icon.slug} x={g.x + i * (TILE + GAP)} y={g.y + 74} at={g.at + 3 + i * 4} bump={kick(frame, g.at + 3 + i * 4, 18)}>
              <LogoTile icon={icon} size={TILE} />
            </Slot>
          ))}
        </React.Fragment>
      ))}
      {extra.map((e, i) => (
        <Slot key={e.icon.slug} x={e.x} y={e.y} at={masih + i * 5} rotate={e.r + float(frame, i * 3, 2)} bump={kick(frame, lagi, 22)}>
          <LogoTile icon={e.icon} size={112} />
        </Slot>
      ))}
      <Sparks at={lagi} cx={500} cy={1010} r={260} />
    </AbsoluteFill>
  );
};

/** 06 — CTA: "Mau tugas akhirmu kelar…? Langsung klik link di bawah ini buat konsultasi gratis ya!" */
const L06: React.FC = () => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const card = useCard();
  const { start } = useLineFrames("06");
  const kelar = useAtWord("06", "kelar");
  const mereka = useAtWord("06", "mereka?");
  const langsung = useAtWord("06", "Langsung");
  const klik = useAtWord("06", "klik");
  const konsultasi = useAtWord("06", "konsultasi");
  const gratis = useAtWord("06", "gratis");
  const press = kick(frame, klik, 16) + kick(frame, konsultasi, 18);
  const arrowBob = Math.max(0, Math.sin((frame - langsung) / 7)) * 26;
  return (
    <AbsoluteFill>
      <SceneExit at={langsung - 4} kind="scale-down">
        <AbsoluteFill>
          <Slot x={300} y={540} at={start + 6} rotate={-4 + wiggle(frame, kelar, 6, 30)} bump={kick(frame, mereka, 24)}>
            <GradCap width={460} />
          </Slot>
          <Sparks at={mereka} cx={530} cy={700} r={200} />
        </AbsoluteFill>
      </SceneExit>
      <Slot x={110} y={540} at={langsung}>
        <div
          style={{
            ...card(44),
            width: 820,
            height: 300,
            background: C.lawnGreen,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${1 - press * 0.06})`,
          }}
        >
          <div style={{ fontFamily: poppins, fontWeight: 800, fontSize: 84, lineHeight: 1.05, color: C.mintCream, textAlign: "center" }}>
            Konsultasi
            <br />
            gratis
          </div>
        </div>
      </Slot>
      <Slot x={700} y={470} at={gratis} rotate={12}>
        <div
          style={{
            ...card(999),
            background: C.kuning,
            padding: "14px 30px",
            fontFamily: poppins,
            fontWeight: 800,
            fontSize: 48,
            color: C.thunder,
          }}
        >
          GRATIS!
        </div>
      </Slot>
      <Sparks at={gratis} cx={520} cy={690} r={260} />
      <Slot x={360} y={880} at={klik}>
        <svg width={170} height={210} viewBox="0 0 170 210" style={{ transform: `translateY(${arrowBob}px)`, overflow: "visible" }}>
          <path
            d="M55 10 H115 V110 H160 L85 200 L10 110 H55 Z"
            fill={C.kuning}
            stroke={C.thunder}
            strokeWidth={BORDER}
            strokeLinejoin="round"
          />
        </svg>
      </Slot>
    </AbsoluteFill>
  );
};

/** Last line stays on screen through the tail (this video has its own CTA, no CtaEnd card). */
const HoldToEnd: React.FC<{ lineId: string; children: React.ReactNode }> = ({ lineId, children }) => {
  const frame = useCurrentFrame();
  const { start } = useLineFrames(lineId);
  return frame >= start ? <AbsoluteFill>{children}</AbsoluteFill> : null;
};

export const Scenes: React.FC = () => (
  <AbsoluteFill>
    <PanelBackdrop />
    <LineTransition lineId="01" kind="cut">
      <L01 />
    </LineTransition>
    <LineTransition lineId="02" kind="whip">
      <L02 />
    </LineTransition>
    <LineTransition lineId="03" kind="scale">
      <L03 />
    </LineTransition>
    <LineTransition lineId="04" kind="whip">
      <L04 />
    </LineTransition>
    <LineTransition lineId="05" kind="scale">
      <L05 />
    </LineTransition>
    <HoldToEnd lineId="06">
      <L06 />
    </HoldToEnd>
    <JoksHost />
  </AbsoluteFill>
);
