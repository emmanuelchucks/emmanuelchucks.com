import type { APIRoute, GetStaticPaths } from "astro";
import { Resvg } from "@resvg/resvg-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import satori from "satori";
import sharp from "sharp";
import {
  dataMeter,
  groqDictate,
  intro,
  kontena,
  marketplace,
  next as terminalNext,
  staffChat,
} from "../../site";

type SatoriInput = Parameters<typeof satori>[0];
type SatoriNode = {
  type: string;
  props: Record<string, unknown>;
  key: string | null;
};

const el = (
  type: string,
  style: Record<string, unknown>,
  ...children: (SatoriNode | string | null | undefined)[]
): SatoriNode => {
  const flat = children.filter((c): c is SatoriNode | string => c !== null && c !== undefined);
  const props: Record<string, unknown> = { style };
  if (flat.length === 1) {
    const [only] = flat;
    props.children = only;
  } else if (flat.length > 1) {
    props.children = flat;
  }
  return { type, props, key: null };
};

const imgNode = (src: string, props: Record<string, unknown>): SatoriNode => ({
  type: "img",
  props: { src, ...props },
  key: null,
});

const asset = (rel: string) => resolve(process.cwd(), "src/assets", rel);

const fontRegular = readFileSync(asset("fonts/bricolage-og-400.ttf"));
const fontBold = readFileSync(asset("fonts/bricolage-og-700.ttf"));

async function toDataUri(
  rel: string,
  opts?: { width?: number; height?: number; fit?: "cover" | "contain" | "inside" },
): Promise<{ src: string; width: number; height: number }> {
  let pipeline = sharp(asset(rel));
  if (opts?.width !== undefined || opts?.height !== undefined) {
    pipeline = pipeline.resize(opts.width, opts.height, {
      fit: opts.fit ?? "inside",
      withoutEnlargement: true,
    });
  }
  const { data, info } = await pipeline.png().toBuffer({ resolveWithObject: true });
  return {
    src: `data:image/png;base64,${data.toString("base64")}`,
    width: info.width,
    height: info.height,
  };
}

interface CardSpec {
  slug: string;
  kind: "home" | "project" | "article";
  title: string;
  subtitle: string;
  meta: string;
  icon?: string;
  iconPair?: [string, string];
  /** Scale multiplier when the PNG has baked-in transparent padding (e.g. macOS icons). */
  iconScale?: number;
  iconGhost?: boolean;
  hero?: string;
  heroFrame?: "phone" | "menu" | "duo" | "wide";
}

const cards: CardSpec[] = [
  {
    slug: "index",
    kind: "home",
    title: intro.name,
    subtitle: intro.line,
    meta: `emmanuelchucks.com · ${intro.place}`,
  },
  {
    slug: "staff-chat",
    kind: "project",
    title: staffChat.title,
    subtitle: staffChat.text,
    meta: staffChat.kind,
    icon: "work/chat-icon-light.png",
    hero: "clips/chat-assistant-private-light.last.png",
    heroFrame: "phone",
  },
  {
    slug: "kontena",
    kind: "project",
    title: kontena.title,
    subtitle: kontena.text,
    meta: kontena.kind,
    icon: "work/kontena-icon.png",
    hero: "work/kontena/paints/shop-palm-light.png",
    heroFrame: "phone",
  },
  {
    slug: "celebrant-and-vendors",
    kind: "project",
    title: marketplace.title,
    subtitle: marketplace.text,
    meta: marketplace.kind,
    iconPair: ["work/vendors-icon.png", "work/celebrant-icon.png"],
    hero: "clips/celebrant-both-accept-light.last.png",
    heroFrame: "duo",
  },
  {
    slug: "groqdictate",
    kind: "project",
    title: groqDictate.title,
    subtitle: groqDictate.text,
    meta: groqDictate.kind,
    icon: "work/groqdictate-icon.png",
    iconScale: 1.085,
    hero: "clips/groqdictate-dictate-light.first.png",
    heroFrame: "phone",
  },
  {
    slug: "datameter",
    kind: "project",
    title: dataMeter.title,
    subtitle: dataMeter.text,
    meta: dataMeter.kind,
    icon: "work/datameter-icon.png",
    iconScale: 1.25,
    hero: "work/datameter-menu-light.png",
    heroFrame: "menu",
  },
  {
    slug: "terminal-call",
    kind: "project",
    title: "Calls in the terminal",
    subtitle: terminalNext,
    meta: "Cloudflare Realtime · early prototype",
    iconGhost: true,
    hero: "work/terminal-call-share.png",
    heroFrame: "wide",
  },
  {
    slug: "writing-benchmarking-ui-taste",
    kind: "article",
    title: "Benchmarking UI taste",
    subtitle: "Scoring a mobile app's design with AI reviewers, and turning what stuck into code.",
    meta: "November 2026 · Kontena",
    icon: "work/kontena-icon.png",
  },
  {
    slug: "writing-assistant-evals",
    kind: "article",
    title: "Building evals I could actually trust",
    subtitle:
      "What it took to trust an AI coworker: false passes, a 16% noise floor, and what green evals missed.",
    meta: "November 2026 · Staff chat assistant",
    icon: "work/chat-icon-light.png",
  },
  {
    slug: "writing-groqdictate",
    kind: "article",
    title: "I reluctantly ragecoded my own dictation app",
    subtitle: "Leaving Superwhisper and falling down an audio rabbit hole.",
    meta: "November 2026 · GroqDictate",
    icon: "work/groqdictate-icon.png",
    iconScale: 1.085,
  },
];

function tileBackground(): SatoriNode[] {
  const tiles: SatoriNode[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      tiles.push(
        el("div", {
          position: "absolute",
          left: col * 244 - 10,
          top: row * 244 - 50,
          width: 240,
          height: 240,
          backgroundColor: "rgba(0, 0, 0, 0.022)",
          borderRadius: 2,
        }),
      );
    }
  }
  tiles.push(
    el("div", {
      position: "absolute",
      left: -140,
      top: -160,
      width: 780,
      height: 620,
      borderRadius: 999,
      backgroundImage:
        "radial-gradient(circle, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0) 68%)",
    }),
  );
  return tiles;
}

async function renderIcon(card: CardSpec, size = 74): Promise<SatoriNode> {
  if (card.iconPair !== undefined) {
    const [back, front] = await Promise.all([
      toDataUri(card.iconPair[0], { width: 120, height: 120 }),
      toDataUri(card.iconPair[1], { width: 120, height: 120 }),
    ]);
    const sub = Math.round(size * 0.72);
    const shift = size - sub;
    return el(
      "div",
      { position: "relative", display: "flex", width: size, height: size },
      imgNode(back.src, {
        width: sub,
        height: sub,
        style: {
          position: "absolute",
          left: shift,
          top: shift,
          borderRadius: Math.round(sub * 0.225),
          boxShadow: "0 2px 10px rgba(60, 48, 28, 0.14)",
        },
      }),
      imgNode(front.src, {
        width: sub,
        height: sub,
        style: {
          position: "absolute",
          left: 0,
          top: 0,
          borderRadius: Math.round(sub * 0.225),
          boxShadow: "0 2px 10px rgba(60, 48, 28, 0.16)",
        },
      }),
    );
  }
  if (card.iconGhost === true || card.icon === undefined) {
    return el("div", {
      display: "flex",
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.225),
      border: "2.5px dashed rgba(25, 24, 22, 0.30)",
    });
  }
  const { src } = await toDataUri(card.icon, { width: 160, height: 160 });
  if (card.iconScale !== undefined) {
    const scaled = Math.round(size * card.iconScale);
    return el(
      "div",
      {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        overflow: "visible",
      },
      imgNode(src, { width: scaled, height: scaled, style: { flexShrink: 0 } }),
    );
  }
  return imgNode(src, {
    width: size,
    height: size,
    style: {
      borderRadius: Math.round(size * 0.225),
      boxShadow: "0 1px 2px rgba(60, 48, 28, 0.16), 0 6px 18px rgba(60, 48, 28, 0.10)",
    },
  });
}

function buildHeroBox(
  hero: { src: string; width: number; height: number } | null,
  frame: CardSpec["heroFrame"],
): SatoriNode | null {
  if (hero === null) return null;
  if (frame === "phone") {
    const w = 304;
    const h = Math.round((w * hero.height) / hero.width);
    return el(
      "div",
      {
        position: "absolute",
        right: 76,
        top: 48,
        width: w,
        height: h,
        display: "flex",
        borderRadius: 34,
        overflow: "hidden",
        border: "1px solid rgba(0, 0, 0, 0.08)",
        boxShadow: "0 2px 4px rgba(60, 48, 28, 0.12), 0 18px 44px rgba(60, 48, 28, 0.16)",
        backgroundColor: "#ffffff",
      },
      imgNode(hero.src, { width: w, height: h }),
    );
  }
  if (frame === "menu") {
    const w = 320;
    const h = Math.round((w * hero.height) / hero.width);
    const top = Math.max(48, Math.round((630 - h) / 2));
    return el(
      "div",
      {
        position: "absolute",
        right: 72,
        top,
        width: w,
        height: h,
        display: "flex",
        borderRadius: 22,
        overflow: "hidden",
        border: "1px solid rgba(0, 0, 0, 0.08)",
        boxShadow: "0 2px 4px rgba(60, 48, 28, 0.12), 0 18px 44px rgba(60, 48, 28, 0.16)",
        backgroundColor: "#f3f3f3",
      },
      imgNode(hero.src, { width: w, height: h }),
    );
  }
  if (frame === "duo") {
    const w = 448;
    const h = Math.round((w * hero.height) / hero.width);
    return el(
      "div",
      {
        position: "absolute",
        right: 56,
        top: 72,
        width: w,
        height: h,
        display: "flex",
        borderRadius: 20,
        overflow: "hidden",
        border: "1px solid rgba(0, 0, 0, 0.08)",
        boxShadow: "0 2px 4px rgba(60, 48, 28, 0.12), 0 18px 44px rgba(60, 48, 28, 0.16)",
        backgroundColor: "#ffffff",
      },
      imgNode(hero.src, { width: w, height: h }),
    );
  }
  const w = 468;
  const h = Math.round((w * hero.height) / hero.width);
  const top = Math.max(64, Math.round((630 - h) / 2));
  return el(
    "div",
    {
      position: "absolute",
      right: 52,
      top,
      width: w,
      height: h,
      display: "flex",
      borderRadius: 16,
      overflow: "hidden",
      border: "1px solid rgba(0, 0, 0, 0.12)",
      boxShadow: "0 2px 4px rgba(60, 48, 28, 0.14), 0 18px 44px rgba(60, 48, 28, 0.18)",
      backgroundColor: "#141416",
    },
    imgNode(hero.src, { width: w, height: h }),
  );
}

async function buildHomeTree(card: CardSpec): Promise<SatoriNode> {
  const [portrait, chatIcon, kontenaIcon, vendorsIcon, celebrantIcon, groqIcon, dataIcon] =
    await Promise.all([
      toDataUri("portrait.webp", { width: 240, height: 240, fit: "cover" }),
      toDataUri("work/chat-icon-light.png", { width: 140, height: 140 }),
      toDataUri("work/kontena-icon.png", { width: 140, height: 140 }),
      toDataUri("work/vendors-icon.png", { width: 100, height: 100 }),
      toDataUri("work/celebrant-icon.png", { width: 100, height: 100 }),
      toDataUri("work/groqdictate-icon.png", { width: 160, height: 160 }),
      toDataUri("work/datameter-icon.png", { width: 160, height: 160 }),
    ]);

  const iconStyle = {
    borderRadius: 16,
    boxShadow: "0 1px 2px rgba(60, 48, 28, 0.16), 0 6px 16px rgba(60, 48, 28, 0.10)",
  };

  const pairIcon = el(
    "div",
    { position: "relative", display: "flex", width: 64, height: 64 },
    imgNode(vendorsIcon.src, {
      width: 45,
      height: 45,
      style: {
        position: "absolute",
        left: 19,
        top: 19,
        borderRadius: 10,
        boxShadow: "0 2px 8px rgba(60, 48, 28, 0.14)",
      },
    }),
    imgNode(celebrantIcon.src, {
      width: 45,
      height: 45,
      style: {
        position: "absolute",
        left: 0,
        top: 0,
        borderRadius: 10,
        boxShadow: "0 2px 8px rgba(60, 48, 28, 0.16)",
      },
    }),
  );

  const scaledBox = (src: string, scale: number) => {
    const dim = Math.round(64 * scale);
    return el(
      "div",
      {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 64,
        height: 64,
        overflow: "visible",
      },
      imgNode(src, { width: dim, height: dim, style: { flexShrink: 0 } }),
    );
  };

  const headerRow = el(
    "div",
    {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      width: "100%",
      gap: 40,
    },
    el(
      "div",
      { display: "flex", flexDirection: "column", gap: 22, maxWidth: 800 },
      el(
        "div",
        { fontSize: 74, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.02 },
        card.title,
      ),
      el(
        "div",
        { fontSize: 33, fontWeight: 400, lineHeight: 1.38, color: "#45433e" },
        card.subtitle,
      ),
    ),
    imgNode(portrait.src, {
      width: 120,
      height: 120,
      style: { borderRadius: 999, boxShadow: "0 2px 12px rgba(60, 48, 28, 0.14)" },
    }),
  );

  const footerRow = el(
    "div",
    { display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" },
    el(
      "div",
      { display: "flex", alignItems: "center", gap: 20 },
      imgNode(chatIcon.src, { width: 64, height: 64, style: iconStyle }),
      imgNode(kontenaIcon.src, { width: 64, height: 64, style: iconStyle }),
      pairIcon,
      scaledBox(groqIcon.src, 1.085),
      scaledBox(dataIcon.src, 1.25),
      el("div", {
        display: "flex",
        width: 64,
        height: 64,
        borderRadius: 15,
        border: "2px dashed rgba(25, 24, 22, 0.28)",
      }),
    ),
    el("div", { fontSize: 22, fontWeight: 400, color: "#5f5c56" }, card.meta),
  );

  return el(
    "div",
    {
      position: "relative",
      display: "flex",
      width: 1200,
      height: 630,
      backgroundColor: "#e5e2db",
      color: "#191816",
      fontFamily: "Bricolage",
      overflow: "hidden",
    },
    ...tileBackground(),
    el(
      "div",
      {
        position: "absolute",
        top: 76,
        left: 84,
        right: 84,
        bottom: 68,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
      headerRow,
      footerRow,
    ),
  );
}

async function buildProjectTree(card: CardSpec): Promise<SatoriNode> {
  const iconNode = await renderIcon(card, 74);
  const heroWidth = card.heroFrame === "phone" || card.heroFrame === "menu" ? 640 : 940;
  const hero = card.hero !== undefined ? await toDataUri(card.hero, { width: heroWidth }) : null;
  const textWidth = card.heroFrame === "phone" || card.heroFrame === "menu" ? 660 : 540;

  return el(
    "div",
    {
      position: "relative",
      display: "flex",
      width: 1200,
      height: 630,
      backgroundColor: "#e5e2db",
      color: "#191816",
      fontFamily: "Bricolage",
      overflow: "hidden",
    },
    ...tileBackground(),
    buildHeroBox(hero, card.heroFrame),
    el(
      "div",
      {
        position: "absolute",
        top: 68,
        left: 80,
        right: 80,
        bottom: 64,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
      el(
        "div",
        { display: "flex", flexDirection: "column", gap: 26, maxWidth: textWidth },
        iconNode,
        el(
          "div",
          { display: "flex", flexDirection: "column", gap: 18 },
          el(
            "div",
            { fontSize: 58, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.04 },
            card.title,
          ),
          el(
            "div",
            { fontSize: 28, fontWeight: 400, lineHeight: 1.4, color: "#45433e" },
            card.subtitle,
          ),
        ),
      ),
      el(
        "div",
        { display: "flex", flexDirection: "column", gap: 6, maxWidth: textWidth },
        el("div", { fontSize: 21, fontWeight: 400, color: "#5f5c56" }, card.meta),
        el(
          "div",
          { fontSize: 21, fontWeight: 700, letterSpacing: "-0.01em", color: "#191816" },
          "emmanuelchucks.com",
        ),
      ),
    ),
  );
}

async function buildArticleTree(card: CardSpec): Promise<SatoriNode> {
  const [portrait, iconNode] = await Promise.all([
    toDataUri("portrait.webp", { width: 120, height: 120, fit: "cover" }),
    renderIcon(card, 64),
  ]);

  const byline = el(
    "div",
    { display: "flex", alignItems: "center", gap: 16 },
    imgNode(portrait.src, {
      width: 52,
      height: 52,
      style: { borderRadius: 999, boxShadow: "0 1px 6px rgba(60, 48, 28, 0.14)" },
    }),
    el(
      "div",
      { display: "flex", flexDirection: "column", gap: 2 },
      el(
        "div",
        { fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em", color: "#191816" },
        intro.name,
      ),
      el("div", { fontSize: 19, fontWeight: 400, color: "#5f5c56" }, card.meta),
    ),
  );

  return el(
    "div",
    {
      position: "relative",
      display: "flex",
      width: 1200,
      height: 630,
      backgroundColor: "#e5e2db",
      color: "#191816",
      fontFamily: "Bricolage",
      overflow: "hidden",
    },
    ...tileBackground(),
    el(
      "div",
      {
        position: "absolute",
        top: 68,
        left: 84,
        right: 84,
        bottom: 64,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
      el(
        "div",
        { display: "flex", flexDirection: "column", gap: 26, maxWidth: 960 },
        iconNode,
        el(
          "div",
          { fontSize: 66, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.04 },
          card.title,
        ),
        el(
          "div",
          { fontSize: 28, fontWeight: 400, lineHeight: 1.4, color: "#45433e", maxWidth: 860 },
          card.subtitle,
        ),
      ),
      el(
        "div",
        { display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" },
        byline,
        el(
          "div",
          { fontSize: 22, fontWeight: 700, letterSpacing: "-0.01em", color: "#191816" },
          "emmanuelchucks.com",
        ),
      ),
    ),
  );
}

export const getStaticPaths: GetStaticPaths = () =>
  cards.map((card) => ({ params: { slug: card.slug } }));

export const GET: APIRoute = async ({ params }) => {
  const card = cards.find((item) => item.slug === params.slug);
  if (card === undefined) return new Response("Not found", { status: 404 });
  let tree: SatoriInput;
  if (card.kind === "home") {
    tree = await buildHomeTree(card);
  } else if (card.kind === "article") {
    tree = await buildArticleTree(card);
  } else {
    tree = await buildProjectTree(card);
  }
  const svg = await satori(tree, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Bricolage", data: fontRegular, weight: 400, style: "normal" },
      { name: "Bricolage", data: fontBold, weight: 700, style: "normal" },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
