import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";
import {
  blinkAt,
  BORDER,
  clamp,
  float,
  kick,
  Sparks,
  useLineFrames,
  useSpringAt,
  wiggle,
} from "../../src/archetypes/parts";
import { useBrand } from "../../src/fondasi/brand/BrandProvider";
import { poppins } from "../../src/fondasi/brand/fonts";
import type { JoksExpression } from "../../src/fondasi/expression";
import { Pop } from "../../src/fondasi/motion/Pop";
import { SceneExit } from "../../src/fondasi/motion/SceneExit";
import { LineTransition } from "../../src/fondasi/motion/transitions";
import {
  useAtWord,
  useTalk,
  useTimeline,
} from "../../src/fondasi/timeline/TimelineProvider";
import { Joks } from "../../src/library/joks/Joks";
import { lerpPose, POSES } from "../../src/library/joks/poses";
import { GradCap } from "../../src/library/props/GradCap";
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
/** Caption sits low, just above the content, left of Joks. */
export const captionBox = { x: 60, y: 520, w: 610 };

const SLUG = "2026-11-03-testimoni-klien";
/** Warm plain paper, as in the owner's reference video (not a Brand Kit token; this ad only). */
const KREM = "#EFEBE3";
/** Card look from the jokoding IG carousels (content/feeds-ig/carousel). */
const CARD_BORDER = "#5F6371";
const CARD_SHADOW = "0 24px 50px -18px rgba(40, 60, 10, 0.35)";
const asset = (file: string) => staticFile(`videos/${SLUG}/assets/${file}`);

/** Native pixel sizes of the screenshots, so highlight boxes can use image coordinates. */
const CHAT = {
  "chat-1.jpg": { w: 1284, h: 532 },
  "chat-2.jpg": { w: 1126, h: 709 },
  "chat-3.jpg": { w: 1600, h: 713 },
} as const;
type ChatFile = keyof typeof CHAT;

/** Joks: mirrored, top right under the logo, beside the caption; may overlap the top of the content. */
const JOKS = { left: 715, top: 420, w: 330 } as const;
/** Content starts below Joks and the caption. */
const TOP = 720;
/** Pointing pose aimed left at the caption (mirrored), clear of the content text below. */
const NUNJUK_JAUH = {
  ...POSES.nunjuk,
  tilt: 4,
  rightHand: { x: 985, y: 560, r: 90, point: true },
};
const POSE_FRAMES = 10;

// ── shared pieces ──────────────────────────────────────────────────────────

const useCard = () => {
  const { palette: C } = useBrand();
  return (radius = 32): React.CSSProperties => ({
    position: "relative",
    border: `7px solid ${CARD_BORDER}`,
    borderRadius: radius,
    boxShadow: CARD_SHADOW,
    overflow: "hidden",
    boxSizing: "border-box",
    background: C.thunder,
  });
};

/** Absolute slot with an entrance pop and a resting tilt. */
const Slot: React.FC<{
  x: number;
  y: number;
  at: number;
  rotate?: number;
  bump?: number;
  children: React.ReactNode;
}> = ({ x, y, at, rotate = 0, bump = 0, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `rotate(${rotate}deg) scale(${1 + bump * 0.06})`,
    }}
  >
    <Pop at={at}>{children}</Pop>
  </div>
);

/** Kuning box drawn over part of a screenshot, given in the image's own pixels. */
const Highlight: React.FC<{
  at: number;
  scale: number;
  rect: { x: number; y: number; w: number; h: number };
}> = ({ at, scale, rect }) => {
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
  /** Show only rows y0..y1 of the screenshot (native px); highlight rects stay in native px. */
  crop?: { y0: number; y1: number };
  highlights?: {
    at: number;
    rect: { x: number; y: number; w: number; h: number };
  }[];
}> = ({ file, width, crop, highlights = [] }) => {
  const card = useCard();
  const { w, h } = CHAT[file];
  const s = (width - 14) / w;
  const y0 = crop?.y0 ?? 0;
  const y1 = crop?.y1 ?? h;
  return (
    <div style={{ ...card(), width, height: (y1 - y0) * s + 14 }}>
      <Img
        src={asset(file)}
        style={{
          width: w * s,
          height: h * s,
          display: "block",
          marginTop: -y0 * s,
        }}
      />
      {highlights.map((hl, i) => (
        <Highlight
          key={i}
          at={hl.at}
          scale={s}
          rect={{ ...hl.rect, y: hl.rect.y - y0 }}
        />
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
        padding: "10px 26px 12px",
        borderRadius: 999,
        background: C.lawnGreen,
        boxShadow: "0 16px 32px -12px rgba(68, 170, 0, 0.6)",
        fontFamily: poppins,
        fontWeight: 700,
        fontSize: 36,
        color: "#FFFFFF",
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
  children?: React.ReactNode;
}> = ({
  file,
  width,
  height,
  cuts,
  until,
  objectPosition = "50% 50%",
  zoom = 1,
  children,
}) => {
  const card = useCard();
  const { fps } = useVideoConfig();
  return (
    <div style={{ ...card(24), width, height }}>
      {cuts.map(([from, srcSec], i) => {
        const to = i + 1 < cuts.length ? cuts[i + 1][0] : until;
        return (
          <Sequence
            key={i}
            from={from}
            durationInFrames={Math.max(1, to - from)}
            layout="none"
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                transform: `scale(${zoom})`,
              }}
            >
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
      {children}
    </div>
  );
};

/** Phone bezel with a tall screenshot scrolling inside. */
const PhoneScroll: React.FC<{
  file: string;
  width: number;
  height: number;
  from: number;
  to: number;
  nativeW: number;
  nativeH: number;
}> = ({ file, width, height, from, to, nativeW, nativeH }) => {
  const frame = useCurrentFrame();
  const card = useCard();
  const inner = width - 14 - 16;
  const imgH = (inner / nativeW) * nativeH;
  const travel = Math.max(0, imgH - (height - 14 - 16));
  const y = interpolate(frame, [from, to], [0, -travel], clamp);
  return (
    <div style={{ ...card(44), width, height, padding: 8 }}>
      <div
        style={{
          width: inner,
          height: height - 14 - 16,
          overflow: "hidden",
          borderRadius: 30,
        }}
      >
        <Img
          src={asset(file)}
          style={{
            width: inner,
            height: imgH,
            transform: `translateY(${y}px)`,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Background of the jokoding IG carousels: pale lime paper, a faint olive grid and
 * soft corner glows. Animated: the grid drifts and the glows breathe.
 */
const CarouselBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const grid = 54;
  const drift = (frame * 0.5) % grid;
  const b = (seed: number, amp = 60) => Math.sin(frame / 80 + seed) * amp;
  return (
    <AbsoluteFill
      style={{
        background: [
          `linear-gradient(rgba(70, 80, 30, 0.065) 2px, transparent 2px) 0 ${drift}px / ${grid}px ${grid}px`,
          `linear-gradient(90deg, rgba(70, 80, 30, 0.065) 2px, transparent 2px) ${drift}px 0 / ${grid}px ${grid}px`,
          `radial-gradient(ellipse ${620 + b(0)}px ${560 + b(1)}px at 0% 0%, #FFF8F0 0%, transparent 70%)`,
          `radial-gradient(ellipse ${640 + b(2)}px ${700 + b(3)}px at 100% 8%, #DCEBC2 0%, transparent 70%)`,
          `radial-gradient(ellipse ${700 + b(4)}px ${640 + b(5)}px at 0% 100%, #D3E9B7 0%, transparent 70%)`,
          `radial-gradient(ellipse ${760 + b(6)}px ${580 + b(7)}px at 100% 100%, #DDEFC9 0%, transparent 70%)`,
          "#F3F6DE",
        ].join(", "),
      }}
    />
  );
};

/** Brand logo from Simple Icons in its own colour, on a white sticker tile. */
const LogoTile: React.FC<{ icon: SimpleIcon; size?: number }> = ({
  icon,
  size = 124,
}) => {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 30,
        background: "#FFFFFF",
        border: "3px solid #E3E6D3",
        boxShadow: CARD_SHADOW,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.56}
        height={size * 0.56}
        role="img"
        aria-label={icon.title}
      >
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
  const ctaStart = Math.round(
    ((timeline.durationMs - timeline.tailMs) / 1000) * fps,
  );

  const l2 = useLineFrames("03").start;
  const sidang = useAtWord("03", "sidang");
  const semoga = useAtWord("03", "Semoga");
  const web = useAtWord("05", "web,");
  const mobile = useAtWord("05", "mobile,");
  const aplikasi = useAtWord("05", "aplikasi,");
  const iot = useAtWord("05", "IoT,");
  const l3 = useLineFrames("01").start;
  const detail = useAtWord("01", "detail");
  const meyakinkan = useAtWord("01", "meyakinkan.");
  const l4 = useLineFrames("04").start;
  const arigatoo = useAtWord("04", "Arigatoo");
  const l5 = useLineFrames("05").start;
  const l6 = useLineFrames("06").start;
  const profil = useAtWord("06", "profil");

  const l1 = useLineFrames("02").start;
  const schedule: [number, JoksExpression][] = [
    [l3, "bingung"],
    [detail, "kaget"],
    [meyakinkan, "jempol"],
    [l1, "halo"],
    [l2, "nunjuk"],
    [l4, "senang"],
    [l5, "nunjuk"],
    [l6, "senang"],
    [profil, "jempol"],
  ];
  let idx = 0;
  for (let i = 0; i < schedule.length; i++)
    if (frame >= schedule[i][0]) idx = i;
  const [at, expr] = schedule[idx];
  const prevExpr = schedule[Math.max(0, idx - 1)][1];
  const t = interpolate(frame, [at, at + POSE_FRAMES], [0, 1], clamp);
  const poseOf = (e: JoksExpression) =>
    e === "nunjuk" ? NUNJUK_JAUH : POSES[e];
  const base = lerpPose(poseOf(prevExpr), poseOf(expr), t);
  // jab the pointing hand on the beats of the lines where Joks points
  const jab =
    kick(frame, sidang, 18) +
    kick(frame, semoga, 18) +
    kick(frame, web, 16) +
    kick(frame, mobile, 16) +
    kick(frame, aplikasi, 16) +
    kick(frame, iot, 16);
  const pose =
    expr === "nunjuk"
      ? {
          ...base,
          rightHand: {
            ...base.rightHand,
            x: base.rightHand.x + jab * 50,
            y: base.rightHand.y,
          },
        }
      : base;

  const talk =
    useTalk("02") +
    useTalk("03") +
    useTalk("01") +
    useTalk("04") +
    useTalk("05") +
    useTalk("06");
  const enter = useSpringAt(-40, "bouncy"); // on screen at frame 0 (cover)
  const exit = useSpringAt(timeline.cta ? ctaStart : 1e9, "snappy");
  const hop =
    kick(frame, detail, 20) +
    kick(frame, meyakinkan, 24) +
    kick(frame, profil, 24);
  const tilt = wiggle(frame, arigatoo, 7, 50);

  const y = (1 - enter) * -260 + exit * 0 - hop * 24 + float(frame, 2, 5);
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
      <Joks
        expression={expr}
        pose={pose}
        talk={talk}
        blink={blinkAt(frame, 3)}
        width={JOKS.w}
        seed={3}
      />
    </div>
  );
};

// ── lines ──────────────────────────────────────────────────────────────────

/** One project card in the opening swipe carousel. */
const ProjectCard: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => {
  const card = useCard();
  return (
    <div style={{ position: "relative", width: SWIPE.w, height: SWIPE.h }}>
      <div style={{ ...card(40), width: SWIPE.w, height: SWIPE.h }}>
        {children}
      </div>
      <div style={{ position: "absolute", left: 28, top: -30 }}>
        <Tag text={label} />
      </div>
    </div>
  );
};

const SWIPE = { cx: 540, y: TOP + 20, w: 560, h: 620, gap: 620 } as const;

/** 02 — "Begini nih testimoni…": cover + project swipe (one card per beat, neighbours peeking). */
const L01: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { palette: C } = useBrand();
  const swipes = [
    useAtWord("02", "testimoni"),
    useAtWord("02", "client"),
    useAtWord("02", "konsultasi"),
  ];
  const jokoding = useAtWord("02", "jokoding.");
  const sp = (at: number) =>
    frame < at
      ? 0
      : spring({
          frame: frame - at,
          fps,
          config: { damping: 16, mass: 0.7, stiffness: 140 },
        });
  const pos = swipes.reduce((a, at) => a + sp(at), 0);
  const media: React.CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  };
  const cards: { label: string; body: React.ReactNode }[] = [
    {
      label: "Smart trash bin",
      body: (
        <Video
          src={asset("trashbin.mp4")}
          muted
          trimBefore={Math.round(13.9 * fps)}
          objectFit="cover"
          style={{ ...media, objectPosition: "50% 45%" }}
        />
      ),
    },
    {
      label: "Bot cek hoaks",
      body: (
        <Img
          src={asset("hoax-4.png")}
          style={{ ...media, objectPosition: "50% 0%" }}
        />
      ),
    },
    {
      label: "Kamera IoT",
      body: (
        <Video
          src={asset("sawit.mp4")}
          muted
          trimBefore={Math.round(6 * fps)}
          objectFit="cover"
          style={{ ...media, objectPosition: "35% 50%" }}
        />
      ),
    },
    {
      label: "Rangkaian ESP32",
      body: <Img src={asset("esp32.jpg")} style={media} />,
    },
  ];

  // finger that performs each swipe: in 10 frames before, drags 16 frames, fades out
  const finger = swipes
    .map((at) => {
      const t = interpolate(
        frame,
        [at - 10, at, at + 16, at + 24],
        [0, 0.0001, 1, 1.0001],
        clamp,
      );
      const o = interpolate(
        frame,
        [at - 10, at - 2, at + 16, at + 24],
        [0, 1, 1, 0],
        clamp,
      );
      return { t, o };
    })
    .find((f) => f.o > 0) ?? { t: 0, o: 0 };
  const fingerX = interpolate(
    finger.t,
    [0, 1],
    [SWIPE.cx + 200, SWIPE.cx - 220],
  );

  return (
    <AbsoluteFill>
      {cards.map((c, i) => {
        const d = i - pos;
        if (Math.abs(d) > 1.6) return null;
        const x = SWIPE.cx - SWIPE.w / 2 + d * SWIPE.gap;
        const scale = 1 - 0.12 * Math.min(1, Math.abs(d));
        const bump = i === cards.length - 1 ? kick(frame, jokoding, 24) : 0;
        return (
          <div
            key={c.label}
            style={{
              position: "absolute",
              left: x,
              top: SWIPE.y,
              transform: `scale(${scale + bump * 0.05}) rotate(${d * 4}deg)`,
              opacity: 1 - 0.35 * Math.min(1, Math.abs(d)),
            }}
          >
            <ProjectCard label={c.label}>{c.body}</ProjectCard>
          </div>
        );
      })}
      {/* swipe finger */}
      <div
        style={{
          position: "absolute",
          left: fingerX - 40,
          top: SWIPE.y + SWIPE.h - 150,
          width: 80,
          height: 80,
          borderRadius: 999,
          background: "rgba(255,255,255,0.85)",
          border: `6px solid ${C.thunder}`,
          boxShadow: "0 10px 24px rgba(0,0,0,0.25)",
          opacity: finger.o,
        }}
      />
      {/* carousel dots */}
      <div
        style={{
          position: "absolute",
          left: SWIPE.cx - 90,
          top: SWIPE.y + SWIPE.h + 34,
          display: "flex",
          gap: 14,
        }}
      >
        {cards.map((c, i) => {
          const on = Math.max(0, 1 - Math.abs(i - pos));
          return (
            <div
              key={c.label}
              style={{
                width: 16 + on * 28,
                height: 16,
                borderRadius: 99,
                background: on > 0.5 ? C.lawnGreen : "#C4C8BC",
              }}
            />
          );
        })}
      </div>
      <Sparks at={jokoding} cx={SWIPE.cx} cy={SWIPE.y + SWIPE.h / 2} r={330} />
    </AbsoluteFill>
  );
};

/** 03 — client 1 ("besok aku sidang") + hoax-checker bot. */
const L02: React.FC = () => {
  const frame = useCurrentFrame();
  const { start, end } = useLineFrames("03");
  const besok = useAtWord("03", "besok");
  const sidang = useAtWord("03", "sidang");
  const semoga = useAtWord("03", "Semoga");
  const bump = kick(frame, semoga, 24);
  return (
    <AbsoluteFill>
      <Slot x={70} y={TOP} at={start + 4} rotate={-1} bump={bump}>
        <ChatCard
          file="chat-1.jpg"
          width={890}
          highlights={[{ at: sidang, rect: { x: 200, y: 175, w: 250, h: 66 } }]}
        />
      </Slot>
      <Sparks at={semoga} cx={880} cy={TOP + 30} r={50} />
      <Slot x={330} y={TOP + 410} at={besok} rotate={-2}>
        <PhoneScroll
          file="hoax-1.png"
          width={420}
          height={370}
          from={besok}
          to={end}
          nativeW={1191}
          nativeH={2576}
        />
      </Slot>
      <Slot x={300} y={TOP + 380} at={besok + 6} rotate={-5}>
        <Tag text="Bot cek hoaks" />
      </Slot>
    </AbsoluteFill>
  );
};

/** Step label strip inside the trash-bin video, changing with each cut. */
const StepStrip: React.FC<{ steps: { at: number; text: string }[] }> = ({
  steps,
}) => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const cur = [...steps].reverse().find((st) => frame >= st.at) ?? steps[0];
  const idx = steps.indexOf(cur);
  const p = interpolate(frame, [cur.at, cur.at + 8], [0, 1], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: 84,
        background: "rgba(50,47,48,0.92)",
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "0 18px",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          background: C.lawnGreen,
          color: "#FFFFFF",
          display: "grid",
          placeItems: "center",
          fontFamily: poppins,
          fontWeight: 800,
          fontSize: 30,
        }}
      >
        {idx + 1}
      </div>
      <div
        style={{
          fontFamily: poppins,
          fontWeight: 700,
          fontSize: 36,
          color: "#FFFFFF",
          opacity: p,
          transform: `translateY(${(1 - p) * 10}px)`,
        }}
      >
        {cur.text}
      </div>
    </div>
  );
};

/** 01 — hook, client 2 ("ditanyain bget… bisa jawab") + smart trash bin in action (scan → AI → dipilah). */
const L03: React.FC = () => {
  const frame = useCurrentFrame();
  const { start, end } = useLineFrames("01");
  const bilang = useAtWord("01", "Pas");
  const ditanyain = useAtWord("01", "ditanyain");
  const detail = useAtWord("01", "detail");
  const jawab = useAtWord("01", "jawab");
  const meyakinkan = useAtWord("01", "meyakinkan.");
  const untungnya = useAtWord("01", "untungnya");
  const bump = kick(frame, meyakinkan, 24);
  const VID = { x: 330, y: TOP + 290, w: 420, h: 490 };
  return (
    <AbsoluteFill>
      <Slot x={80} y={TOP} at={start + 4} bump={bump}>
        <ChatCard
          file="chat-2.jpg"
          width={880}
          crop={{ y0: 258, y1: 568 }}
          highlights={[
            { at: ditanyain, rect: { x: 40, y: 290, w: 740, h: 62 } },
            { at: untungnya, rect: { x: 40, y: 405, w: 870, h: 128 } },
          ]}
        />
      </Slot>
      <Sparks at={meyakinkan} cx={900} cy={TOP + 200} r={60} />
      <Slot x={VID.x} y={VID.y} at={bilang} rotate={-2}>
        <FootageCard
          file="trashbin.mp4"
          width={VID.w}
          height={VID.h}
          cuts={[
            [bilang, 13.7],
            [detail, 19.0],
            [jawab, 27.6],
          ]}
          until={end}
          objectPosition="50% 0%"
        >
          <StepStrip
            steps={[
              { at: bilang, text: "Scan" },
              { at: detail, text: "AI deteksi" },
              { at: jawab, text: "Dipilah" },
            ]}
          />
        </FootageCard>
      </Slot>
      <Slot x={300} y={TOP + 258} at={bilang + 6} rotate={-4}>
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
      <Slot
        x={90}
        y={TOP}
        at={start + 4}
        rotate={-1}
        bump={kick(frame, arigatoo, 26)}
      >
        <ChatCard
          file="chat-3.jpg"
          width={870}
          highlights={[
            { at: wisuda, rect: { x: 100, y: 112, w: 900, h: 156 } },
            { at: arigatoo, rect: { x: 95, y: 355, w: 560, h: 85 } },
          ]}
        />
      </Slot>
      <Sparks at={wisuda} cx={900} cy={TOP + 60} r={50} />
      <Slot x={200} y={TOP + 430} at={tinggal} rotate={2}>
        <FootageCard
          file="sawit.mp4"
          width={680}
          height={340}
          cuts={[[tinggal, 4]]}
          until={end}
          zoom={zoom}
        />
      </Slot>
      <Slot x={180} y={TOP + 400} at={tinggal + 6} rotate={-4}>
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
  const kerjain = useAtWord("05", "dampingi");
  const banyak = useAtWord("05", "banyak");
  const loh = useAtWord("05", "loh,");
  const web = useAtWord("05", "web,");
  const mobile = useAtWord("05", "mobile,");
  const aplikasi = useAtWord("05", "aplikasi,");
  const iot = useAtWord("05", "IoT,");
  const masih = useAtWord("05", "masih");
  const lagi = useAtWord("05", "lagi!");

  const thumbs: {
    file: string;
    label: string;
    x: number;
    y: number;
    r: number;
    at: number;
  }[] = [
    {
      file: "hoax-1.png",
      label: "Bot cek hoaks",
      x: 80,
      y: TOP + 70,
      r: -1.5,
      at: start + 8,
    },
    {
      file: "trashbin-poster.jpg",
      label: "Smart trash bin",
      x: 520,
      y: TOP + 110,
      r: 1.5,
      at: kerjain,
    },
    {
      file: "esp32.jpg",
      label: "Rangkaian ESP32",
      x: 80,
      y: TOP + 430,
      r: 1.5,
      at: banyak,
    },
    {
      file: "sawit-poster.jpg",
      label: "Kamera IoT",
      x: 520,
      y: TOP + 430,
      r: -1.5,
      at: loh,
    },
  ];
  const TILE = 124;
  const GAP = 16;
  const groups: {
    label: string;
    icons: SimpleIcon[];
    x: number;
    y: number;
    at: number;
  }[] = [
    {
      label: "Web",
      icons: [siReact, siNextdotjs, siLaravel],
      x: 70,
      y: TOP,
      at: web,
    },
    { label: "Mobile", icons: [siFlutter], x: 560, y: TOP, at: mobile },
    {
      label: "Aplikasi",
      icons: [siPython, siFlask, siN8n],
      x: 70,
      y: TOP + 250,
      at: aplikasi,
    },
    {
      label: "IoT",
      icons: [siArduino, siEspressif, siRaspberrypi],
      x: 520,
      y: TOP + 250,
      at: iot,
    },
  ];
  const extra: { icon: SimpleIcon; x: number; y: number; r: number }[] = [
    { icon: siTensorflow, x: 110, y: TOP + 520, r: -8 },
    { icon: siYolo, x: 310, y: TOP + 545, r: 6 },
    { icon: siMysql, x: 510, y: TOP + 515, r: -4 },
    { icon: siSupabase, x: 710, y: TOP + 540, r: 7 },
  ];

  return (
    <AbsoluteFill>
      <SceneExit at={web - 8} kind="scale-down">
        <AbsoluteFill>
          {thumbs.map((th) => (
            <Slot
              key={th.file}
              x={th.x}
              y={th.y}
              at={th.at}
              rotate={th.r + float(frame, th.x, 0.6)}
              bump={kick(frame, banyak, 22)}
            >
              <div style={{ position: "relative" }}>
                <div
                  style={{
                    ...card(28),
                    width: 400,
                    height: 300,
                    background: "#FFFFFF",
                    padding: 8,
                  }}
                >
                  <Img
                    src={asset(th.file)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "50% 30%",
                      borderRadius: 20,
                    }}
                  />
                </div>
                <div style={{ position: "absolute", left: 20, top: -28 }}>
                  <Tag text={th.label} />
                </div>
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
            <Slot
              key={icon.slug}
              x={g.x + i * (TILE + GAP)}
              y={g.y + 74}
              at={g.at + 3 + i * 4}
              bump={kick(frame, g.at + 3 + i * 4, 18)}
            >
              <LogoTile icon={icon} size={TILE} />
            </Slot>
          ))}
        </React.Fragment>
      ))}
      {extra.map((e, i) => (
        <Slot
          key={e.icon.slug}
          x={e.x}
          y={e.y}
          at={masih + i * 5}
          rotate={e.r + float(frame, i * 3, 2)}
          bump={kick(frame, lagi, 22)}
        >
          <LogoTile icon={e.icon} size={112} />
        </Slot>
      ))}
      <Sparks at={lagi} cx={500} cy={TOP + 580} r={280} />
    </AbsoluteFill>
  );
};

/** 06 — CTA profile visit: "Mau project tugas akhirmu dibimbing…? Langsung cek profil jokoding, terus follow…" */
const L06: React.FC = () => {
  const frame = useCurrentFrame();
  const { palette: C } = useBrand();
  const card = useCard();
  const { start } = useLineFrames("06");
  const dibimbing = useAtWord("06", "dibimbing");
  const mereka = useAtWord("06", "mereka?");
  const langsung = useAtWord("06", "Langsung");
  const cek = useAtWord("06", "cek");
  const profil = useAtWord("06", "profil");
  const follow = useAtWord("06", "follow");
  const press = kick(frame, cek, 16) + kick(frame, profil, 18);
  const arrowBob = Math.max(0, Math.sin((frame - langsung) / 7)) * 26;
  return (
    <AbsoluteFill>
      <SceneExit at={langsung - 4} kind="scale-down">
        <AbsoluteFill>
          <Slot
            x={300}
            y={TOP + 60}
            at={start + 6}
            rotate={-4 + wiggle(frame, dibimbing, 6, 30)}
            bump={kick(frame, mereka, 24)}
          >
            <GradCap width={460} />
          </Slot>
          <Sparks at={mereka} cx={530} cy={TOP + 220} r={200} />
        </AbsoluteFill>
      </SceneExit>
      <Slot x={130} y={TOP + 40} at={langsung}>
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
          <div
            style={{
              fontFamily: poppins,
              fontWeight: 800,
              fontSize: 84,
              lineHeight: 1.05,
              color: C.mintCream,
              textAlign: "center",
            }}
          >
            Cek profil
            <br />
            @jokoding
          </div>
        </div>
      </Slot>
      <Slot x={90} y={TOP - 14} at={follow} rotate={-10}>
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
          FOLLOW!
        </div>
      </Slot>
      <Sparks at={follow} cx={540} cy={TOP + 190} r={260} />
      <Slot x={455} y={TOP + 380} at={cek}>
        <svg
          width={170}
          height={210}
          viewBox="0 0 170 210"
          style={{
            transform: `translateY(${arrowBob}px)`,
            overflow: "visible",
          }}
        >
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
const HoldToEnd: React.FC<{ lineId: string; children: React.ReactNode }> = ({
  lineId,
  children,
}) => {
  const frame = useCurrentFrame();
  const { start } = useLineFrames(lineId);
  return frame >= start ? <AbsoluteFill>{children}</AbsoluteFill> : null;
};

export const Scenes: React.FC = () => (
  <AbsoluteFill>
    <CarouselBackdrop />
    <LineTransition lineId="01" kind="cut">
      <L03 />
    </LineTransition>
    <LineTransition lineId="02" kind="whip">
      <L01 />
    </LineTransition>
    <LineTransition lineId="03" kind="whip">
      <L02 />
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
