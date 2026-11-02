import React from "react";
import { AbsoluteFill } from "remotion";
import { Hook } from "../../src/archetypes/Hook";
import { JoksSolusi } from "../../src/archetypes/JoksSolusi";
import { Langkah } from "../../src/archetypes/Langkah";
import { Backdrop } from "../../src/archetypes/parts";
import { LineTransition } from "../../src/fondasi/motion/transitions";
import { Person } from "../../src/library/characters/Person";
import { Laptop } from "../../src/library/props/Laptop";

/** Fixture video: one archetype per Baris VO, proving VideoShell end to end. */

export const background: "light" | "dark" = "light";

export const Scenes: React.FC = () => (
  <AbsoluteFill>
    <Backdrop />
    <LineTransition lineId="01" kind="cut">
      <Hook
        lineId="01"
        headline="Deadline besok?"
        character={<Person look={{ hair: "pendek", skin: 1, outfit: "lawnGreen" }} mood="panik" pose="duduk" width={340} />}
      />
    </LineTransition>
    <LineTransition lineId="02" kind="whip">
      <JoksSolusi lineId="02" prop={<Laptop side="front" glow={0.9} width={280} />} />
    </LineTransition>
    <LineTransition lineId="03" kind="scale">
      <Langkah
        lineId="03"
        items={[
          { title: "Chat", at: "chat" },
          { title: "WhatsApp", at: "whatsapp" },
          { title: "Link bio", at: "bio" },
        ]}
      />
    </LineTransition>
  </AbsoluteFill>
);
