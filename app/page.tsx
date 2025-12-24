"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";

// ------------------------------------------------------------
// Inline icons (no deps)
// ------------------------------------------------------------

type IconProps = React.SVGProps<SVGSVGElement> & { className?: string };

function PlayIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M6 5v14" />
      <path d="M18 5v14" />
    </svg>
  );
}
function ShuffleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M16 3h5v5" />
      <path d="M4 20l6-6" />
      <path d="M14 14l6 6" />
      <path d="M21 16v5h-5" />
      <path d="M4 4l6 6" />
      <path d="M14 10l7-7" />
    </svg>
  );
}
function RotateCcwIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}
function SettingsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 21v-7" />
      <path d="M4 10V3" />
      <path d="M12 21v-9" />
      <path d="M12 8V3" />
      <path d="M20 21v-5" />
      <path d="M20 12V3" />
      <path d="M2 14h4" />
      <path d="M10 8h4" />
      <path d="M18 16h4" />
    </svg>
  );
}
function XIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M18 6L6 18" />
      <path d="M6 6l12 12" />
    </svg>
  );
}
function TrashIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M6 6l1 16h10l1-16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

// ------------------------------------------------------------
// Types
// ------------------------------------------------------------

type Suit = "♦" | "♣" | "♥" | "♠";
type Rank = "A" | "K" | "Q" | "J" | "10" | "9" | "8" | "7" | "6" | "5" | "4" | "3" | "2";

type Card = { id: string; rank: Rank; suit: Suit; color: "red" | "black" };

type Game = "ruiten7" | "klaver8";

type Settings = {
  game: Game;
  mode: "auto" | "manual";
  dealSpeedMs: number;
  showHistory: boolean;
  hitDelayMs: number;
  quoteHoldMs: number;
};

type Player = { name: string };

type Phase = "setup" | "game";

type ScoreMap = Record<string, number>;

type HitEvent = { playerIdx: number; card: Card; type: "ATJE" | "HALVE" };

type DealAnim = {
  key: string;
  card: Card;
  from: { xPct: number; yPct: number };
  to: { xPct: number; yPct: number };
  stage: "spawn" | "fly";
};

type Bubble = { id: number; playerIdx: number; text: string };

type QuoteKind = "deal" | "shuffle" | "reset" | "hit_r7" | "hit_c8" | "cruijff";

// ------------------------------------------------------------
// Constants
// ------------------------------------------------------------

const STORAGE_KEY = "sb_kroeg_de_koperberg_v21";
const TARGET_RUITEN7 = "7♦";
const TARGET_KLAVER8 = "8♣";

const DEFAULT_NAMES = Array.from({ length: 12 }).map((_, i) => `Speler ${i + 1}`);

const DEFAULT_SETTINGS: Settings = {
  game: "ruiten7",
  mode: "auto",
  dealSpeedMs: 1400,
  showHistory: true,
  hitDelayMs: 700,
  quoteHoldMs: 2800
};

const QUOTES: Record<QuoteKind, readonly string[]> = {
  deal: [
    "Gooi d’r in.",
    "Deel dan, maat.",
    "Rustig… of juist niet.",
    "De tafel beslist.",
    "Wie niet drinkt, raakt niet dronken.",
    "Koperberg-energie.",
    "Biertje klaar?",
    "Niet praten, kaarten.",
    "Komt-ie aan.",
    "Op papier was dit top.",
    "Nog eentje dan…",
    "Niet kieken hè.",
    "Kroeglogica: jij pakt ’m, jij drinkt ’m."
  ],
  shuffle: ["Schudden & bidden.", "Husselen!", "Nieuwe kansen.", "Koperberg-ready.", "Niet vals hè.", "Tafel beslist."],
  reset: ["Nieuw pakje. Zelfde ellende.", "Opnieuw!", "Weer rond.", "Nieuwe ronde, nieuw leed.", "Pakje vol hoop."],
  hit_r7: ["ATJE! Hele glas leeg.", "Bam. Ruiten 7.", "Glas leeg, geen discussie.", "Jij bent ’m. Succes.", "Koperberg-wet: leeg is leeg."],
  hit_c8: ["HALVE LITER!", "Grote jongen. Grote straf.", "Dat tikt aan.", "Bam, klaver 8.", "Dit is geen spel meer, dit is arbeid."],
  cruijff: [
    "Je ziet ’t pas als je ’t drinkt.",
    "Elk nadeel heb z’n biervoordeel.",
    "Simpel spel. Moeilijk glas.",
    "Als je niet drinkt, word je niet dronken.",
    "Logisch toch?"
  ]
};

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function pickOne<T>(arr: readonly T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickQuote(kind: QuoteKind) {
  if ((kind === "deal" || kind === "shuffle" || kind === "reset") && Math.random() < 0.35) return pickOne(QUOTES.cruijff);
  return pickOne(QUOTES[kind]);
}

const SUITS: Suit[] = ["♦", "♣", "♥", "♠"];
const RANKS: Rank[] = ["A", "K", "Q", "J", "10", "9", "8", "7", "6", "5", "4", "3", "2"];

function makeDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const color: Card["color"] = suit === "♦" || suit === "♥" ? "red" : "black";
      deck.push({ id: `${rank}${suit}`, rank, suit, color });
    }
  }
  return deck;
}

function shuffle<T>(arr: T[], seed?: number): T[] {
  const a = [...arr];
  let t = seed ?? Math.floor(Math.random() * 2147483647);
  const rand = () => (t = (1103515245 * t + 12345) % 2147483647) / 2147483647;
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getTarget(game: Game) {
  return game === "ruiten7" ? TARGET_RUITEN7 : TARGET_KLAVER8;
}
function getLabel(game: Game) {
  return game === "ruiten7" ? "ATJES" : "HALVES";
}
function ruleText(game: Game) {
  return game === "ruiten7"
    ? "Ruiten 7 = ATJE (glas leeg) → spel stopt → nieuw pakje"
    : "Klaver 8 = HALVE LITER → spel stopt → nieuw pakje";
}

function makeUniqueNames(raw: string[]) {
  const seen = new Map<string, number>();
  return raw.map((n, i) => {
    const base = (n || "").trim() || `Speler ${i + 1}`;
    const key = base.toLowerCase();
    const count = seen.get(key) ?? 0;
    seen.set(key, count + 1);
    if (count === 0) return base;
    return `${base} (${count + 1})`;
  });
}

function makePlayersFromNames(names: string[]): Player[] {
  return names.map((raw, idx) => ({ name: (raw || "").trim() || `Speler ${idx + 1}` }));
}

function seatXY(idx: number, total: number, rX: number, rY: number) {
  const angle = (-90 + (360 * idx) / Math.max(1, total)) * (Math.PI / 180);
  const x = 50 + Math.cos(angle) * rX;
  const y = 50 + Math.sin(angle) * rY;
  return { x, y };
}

function nameTagStyle(idx: number, total: number) {
  const outRX = total >= 10 ? 44 : total >= 8 ? 46 : 48;
  const outRY = total >= 10 ? 34 : total >= 8 ? 36 : 38;
  const { x, y } = seatXY(idx, total, outRX, outRY);
  return { left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" } as React.CSSProperties;
}

function cardSpotStyle(idx: number, total: number) {
  const inRX = total >= 10 ? 30 : total >= 8 ? 32 : 34;
  const inRY = total >= 10 ? 25 : total >= 8 ? 27 : 29;
  const { x, y } = seatXY(idx, total, inRX, inRY);
  return { left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" } as React.CSSProperties;
}

function tallyMarks(n: number) {
  if (!n) return "";
  return Array.from({ length: n }).map(() => "—").join(" ");
}

// ------------------------------------------------------------
// Minimal self-tests
// ------------------------------------------------------------

function runSelfTestsOnce() {
  if (typeof window === "undefined") return;
  const w = window as any;
  if (w.__SB_SELFTEST_RAN__) return;
  w.__SB_SELFTEST_RAN__ = true;
  try {
    const d = makeDeck();
    const ids = new Set(d.map((c) => c.id));
    if (d.length !== 52 || ids.size !== 52) console.warn("[SB] deck test failed", { len: d.length, uniq: ids.size });
    const s1 = shuffle(d, 123).map((c) => c.id).join(",");
    const s2 = shuffle(d, 123).map((c) => c.id).join(",");
    if (s1 !== s2) console.warn("[SB] shuffle determinism test failed");
    const names = makeUniqueNames(["Speler", "Speler", "speler", "Speler "]);
    const uniq = new Set(names.map((n) => n.toLowerCase()));
    if (uniq.size !== names.length) console.warn("[SB] unique names test failed", names);
  } catch (e) {
    console.warn("[SB] self tests crashed", e);
  }
}

// ------------------------------------------------------------
// UI pieces
// ------------------------------------------------------------

function GlobalStyles() {
  return (
    <style>{`
      @keyframes sb-flicker { 0%,18%,22%,25%,53%,57%,100%{opacity:1} 20%,24%,55%{opacity:.72} 56%{opacity:.86} }
      @keyframes sb-neon { 0%,100%{filter:drop-shadow(0 0 10px rgba(247,212,0,.25)) drop-shadow(0 0 22px rgba(247,212,0,.18))} 50%{filter:drop-shadow(0 0 16px rgba(247,212,0,.35)) drop-shadow(0 0 34px rgba(247,212,0,.22))} }
      @keyframes sb-smoke { 0%{transform:translate3d(-6%,0,0) scale(1);opacity:.35} 50%{transform:translate3d(6%,-2%,0) scale(1.03);opacity:.45} 100%{transform:translate3d(-6%,0,0) scale(1);opacity:.35} }
      @keyframes sb-pop { 0%{transform:translate(-50%,-50%) scale(.92);opacity:0} 100%{transform:translate(-50%,-50%) scale(1);opacity:1} }
      @keyframes sb-fly { 0%{transform:translate(-50%,-50%) scale(.95);opacity:0} 12%{opacity:1} 100%{transform:translate(-50%,-50%) scale(1);opacity:1} }
    `}</style>
  );
}

function PubBackground() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-black" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(1200px 600px at 50% 12%, rgba(255,190,120,.10), transparent 60%)," +
            "radial-gradient(900px 520px at 20% 52%, rgba(255,170,90,.08), transparent 62%)," +
            "radial-gradient(900px 520px at 82% 52%, rgba(255,170,90,.06), transparent 62%)," +
            "radial-gradient(900px 520px at 50% 90%, rgba(247,212,0,.05), transparent 62%)," +
            "linear-gradient(180deg, rgba(6,6,8,.94), rgba(0,0,0,.82) 55%, rgba(0,0,0,.96))"
        }}
      />

      {/* bar wall */}
      <div className="absolute left-0 right-0 top-0 h-[38%]">
        <div
          className="absolute inset-0 opacity-95"
          style={{
            backgroundImage:
              "repeating-linear-gradient(180deg, rgba(255,255,255,.06) 0 1px, rgba(0,0,0,.0) 1px 18px)," +
              "linear-gradient(180deg, rgba(20,12,8,.95), rgba(6,6,8,.92))"
          }}
        />
        <div className="absolute left-[7%] right-[7%] top-[16%] flex items-end justify-between opacity-55">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="rounded-sm bg-white/10" style={{ width: 10 + (i % 3) * 2, height: 28 + (i % 5) * 6 }} />
          ))}
        </div>
        <div
          className="absolute left-[8%] right-[8%] top-[48%] h-[2px]"
          style={{
            background: "linear-gradient(90deg, transparent, rgba(247,212,0,.45), rgba(247,212,0,.18), rgba(247,212,0,.45), transparent)",
            filter: "drop-shadow(0 0 16px rgba(247,212,0,.18))"
          }}
        />
        <div className="absolute left-[9%] top-[56%] rounded-2xl border border-[rgba(247,212,0,.22)] px-4 py-2" style={{ background: "rgba(0,0,0,.35)", animation: "sb-neon 3.6s ease-in-out infinite" }}>
          <div className="text-[12px] font-black tracking-[0.22em] text-[#f7d400]" style={{ textShadow: "0 0 18px rgba(247,212,0,.28)" }}>
            STW.BOYS
          </div>
        </div>
        <div className="absolute left-[9%] top-[68%] rounded-2xl border border-white/10 px-4 py-2 opacity-90" style={{ background: "rgba(12,12,14,.35)", animation: "sb-flicker 8.5s infinite" }}>
          <div className="text-[11px] font-extrabold tracking-[0.18em] text-white/85">STEENWIJKER BOYS</div>
        </div>
      </div>

      {/* smoke */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(640px 300px at 18% 42%, rgba(255,255,255,.11), transparent 64%)," +
            "radial-gradient(760px 340px at 86% 48%, rgba(255,255,255,.10), transparent 66%)," +
            "radial-gradient(980px 420px at 50% 82%, rgba(255,255,255,.08), transparent 66%)",
          animation: "sb-smoke 8s ease-in-out infinite"
        }}
      />

      {/* grain */}
      <div
        className="absolute inset-0 opacity-[0.16] mix-blend-overlay"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,.28) 1px, transparent 1px)",
          backgroundSize: "8px 8px"
        }}
      />

      <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(circle at 50% 45%, transparent 33%, rgba(0,0,0,.76) 78%)" }} />
    </div>
  );
}

function BoysBadge({ size = 34 }: { size?: number }) {
  return (
    <div
      className="grid place-items-center rounded-full border border-black/40"
      style={{
        width: size,
        height: size,
        background:
          "radial-gradient(circle at 30% 30%, rgba(255,255,255,.22), transparent 55%), linear-gradient(180deg, #f7d400, #d8b800)",
        boxShadow: "0 12px 30px rgba(0,0,0,.40), inset 0 0 0 1px rgba(0,0,0,.35)"
      }}
      aria-label="Steenwijker Boys badge"
      title="Steenwijker Boys"
    >
      <div className="rounded-full bg-black/90 px-2 py-1">
        <div className="text-[10px] font-black tracking-widest text-[#f7d400]">SB</div>
      </div>
    </div>
  );
}

function KoperbergSign() {
  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30" style={{ animation: "sb-neon 3.2s ease-in-out infinite" }}>
      <div className="absolute left-10 -top-3 h-5 w-[2px] bg-white/20" />
      <div className="absolute right-10 -top-3 h-5 w-[2px] bg-white/20" />

      <div
        className="px-5 py-3 rounded-[28px] border"
        style={{
          borderColor: "rgba(247,212,0,.34)",
          backgroundImage:
            "linear-gradient(135deg, rgba(132,78,26,.92), rgba(56,28,10,.95))," +
            "radial-gradient(420px 120px at 50% 18%, rgba(255,255,255,.10), transparent 62%)",
          boxShadow:
            "0 18px 80px rgba(0,0,0,.72), inset 0 0 0 1px rgba(0,0,0,.45), 0 0 80px rgba(247,212,0,.16)",
          transform: "rotate(-1.2deg)"
        }}
      >
        <div className="absolute -inset-[2px] rounded-[30px]" style={{ boxShadow: "0 0 0 1px rgba(247,212,0,.22), 0 0 34px rgba(247,212,0,.16)" }} />
        <div className="flex items-center gap-4 relative" style={{ animation: "sb-flicker 7.5s infinite" }}>
          <BoysBadge size={36} />
          <div>
            <div className="text-[11px] tracking-[0.34em] text-[rgb(255,241,170)] font-extrabold">KROEG</div>
            <div className="tracking-widest text-[#f7d400] font-black text-[15px] sm:text-[18px]" style={{ textShadow: "0 0 22px rgba(247,212,0,.22)" }}>
              DE KOPERBERG
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeckBack({ size = "md" }: { size?: "sm" | "md" }) {
  const w = size === "sm" ? "w-[46px] h-[66px]" : "w-[84px] h-[120px] sm:w-[96px] sm:h-[136px]";
  const textSize = size === "sm" ? "text-[10px]" : "text-[12px]";
  return (
    <div
      className={`relative ${w} rounded-2xl border border-black/30 overflow-hidden shadow-[0_14px_35px_rgba(0,0,0,.55)]`}
      style={{ background: "#f7d400", boxShadow: "0 14px 35px rgba(0,0,0,.55), inset 0 0 0 1px rgba(0,0,0,.25)" }}
    >
      <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,.22) 0 2px, rgba(255,255,255,.10) 2px 7px)" }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,.20),transparent_62%)]" />
      <div className="absolute inset-0 grid place-items-center">
        <div className={`font-black tracking-[0.18em] ${textSize} text-black`} style={{ textShadow: "0 1px 0 rgba(255,255,255,.14)" }}>
          STW.BOYS
        </div>
      </div>
    </div>
  );
}

function CardFace({ card }: { card: Card }) {
  const isRed = card.color === "red";
  return (
    <div className={isRed ? "text-red-700" : "text-black"}>
      <div className="absolute top-1.5 left-2 text-[14px] font-black leading-none">
        <div>{card.rank}</div>
        <div className="-mt-1">{card.suit}</div>
      </div>
      <div className={("absolute inset-0 grid place-items-center text-[34px] font-black " + (isRed ? "text-red-700/85" : "text-black/85")) as string}>
        {card.suit}
      </div>
    </div>
  );
}

function CardOnTable({ card, rotation = 0 }: { card: Card | null; rotation?: number }) {
  return (
    <div
      className="relative w-[66px] h-[94px] sm:w-[74px] sm:h-[104px] rounded-xl overflow-hidden"
      style={{
        transform: `rotate(${rotation}deg)`,
        background: card ? "linear-gradient(180deg, #fff3a5 0%, #f7d400 100%)" : "rgba(255,255,255,.06)",
        boxShadow: card
          ? "0 18px 40px rgba(0,0,0,.60), 0 0 0 1px rgba(0,0,0,.35), 0 0 30px rgba(255,255,255,.06)"
          : "0 16px 34px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.10)"
      }}
    >
      <div className="absolute inset-0 rounded-xl" style={{ boxShadow: "inset 0 0 0 1px rgba(0,0,0,.28), inset 0 0 0 2px rgba(255,255,255,.10)" }} />
      {card ? (
        <>
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,.22) 0 2px, rgba(255,255,255,.10) 2px 7px)" }} />
          <div className="absolute inset-0" style={{ boxShadow: "inset 0 -18px 40px rgba(0,0,0,.10)" }} />
          <CardFace card={card} />
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <DeckBack size="sm" />
        </div>
      )}
    </div>
  );
}

function WoodTable({ centerText = "STW.BOYS" }: { centerText?: string }) {
  return (
    <>
      <div
        className="absolute inset-[12%] sm:inset-[11%] rounded-[86px] sm:rounded-[100px]"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(35,18,8,.94), rgba(10,6,4,.90))," +
            "radial-gradient(1200px 640px at 40% 30%, rgba(255,255,255,.10), transparent 60%)",
          boxShadow: "0 22px 90px rgba(0,0,0,.72), inset 0 0 0 1px rgba(0,0,0,.58), inset 0 22px 55px rgba(0,0,0,.60)"
        }}
      />
      <div
        className="absolute inset-[15%] sm:inset-[14%] rounded-[78px] sm:rounded-[92px] border"
        style={{
          borderColor: "rgba(247,212,0,.18)",
          backgroundImage:
            "radial-gradient(1100px_520px_at_30%_30%, rgba(255,255,255,.08), transparent 62%)," +
            "radial-gradient(900px_520px_at_70%_70%, rgba(0,0,0,.34), transparent 60%)," +
            "repeating-linear-gradient(90deg, rgba(0,0,0,.14) 0 2px, rgba(255,255,255,.05) 2px 7px)," +
            "linear-gradient(135deg, rgba(170,104,36,.86), rgba(64,30,10,.92))",
          boxShadow: "inset 0 0 0 1px rgba(0,0,0,.44), inset 0 34px 160px rgba(0,0,0,.66)"
        }}
      />
      <div
        className="absolute inset-[18%] sm:inset-[17%] rounded-[74px] sm:rounded-[88px] opacity-[0.22]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(12deg, rgba(0,0,0,.0) 0 10px, rgba(255,255,255,.06) 10px 11px)," +
            "repeating-linear-gradient(102deg, rgba(0,0,0,.0) 0 14px, rgba(0,0,0,.14) 14px 15px)"
        }}
      />
      <div
        className="absolute inset-[17%] sm:inset-[16%] rounded-[76px] sm:rounded-[90px] opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgba(255,255,255,.20), transparent 46%)," +
            "radial-gradient(700px 300px at 35% 22%, rgba(255,255,255,.14), transparent 62%)"
        }}
      />

      {/* center logo */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[10]">
        <div
          className="rounded-[999px] border border-[rgba(247,212,0,.20)] px-5 py-3"
          style={{
            background: "rgba(0,0,0,.34)",
            boxShadow: "0 0 0 1px rgba(0,0,0,.35), 0 18px 60px rgba(0,0,0,.65)",
            animation: "sb-neon 4.2s ease-in-out infinite"
          }}
        >
          <div className="text-[12px] sm:text-[13px] font-black tracking-[0.28em] text-[#f7d400]" style={{ textShadow: "0 0 20px rgba(247,212,0,.25)" }}>
            {centerText}
          </div>
        </div>
      </div>
    </>
  );
}

function SpeechBubble({ text }: { text: string }) {
  return (
    <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-[80]" style={{ animation: "sb-pop .12s ease-out" }}>
      <div className="max-w-[300px] rounded-2xl border border-white/12 bg-black/80 px-3 py-2 text-[12px] text-white" style={{ boxShadow: "0 0 0 1px rgba(247,212,0,.10), 0 18px 70px rgba(0,0,0,.70)" }}>
        <span className="text-white/90">{text}</span>
      </div>
      <div className="mx-auto h-0 w-0 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-black/80" />
    </div>
  );
}

function NameTag({ name, active, bubble }: { name: string; active: boolean; bubble?: string }) {
  return (
    <div className="relative">
      {bubble && <SpeechBubble text={bubble} />}
      <div
        className={
          "px-3 py-2 rounded-2xl border backdrop-blur text-center shadow-[0_14px_45px_rgba(0,0,0,.55)] " +
          (active ? "border-[rgba(247,212,0,.55)] bg-[rgba(247,212,0,.12)]" : "border-white/10 bg-white/5")
        }
        style={{
          boxShadow: active
            ? "0 0 0 1px rgba(247,212,0,.18), 0 0 55px rgba(247,212,0,.14), 0 14px 45px rgba(0,0,0,.55)"
            : "0 14px 45px rgba(0,0,0,.55)"
        }}
      >
        <div className={("text-[12px] sm:text-[13px] font-extrabold truncate " + (active ? "text-[rgb(255,241,170)]" : "text-white")) as string}>{name}</div>
        <div className="mt-1 h-[2px] rounded-full" style={{ background: active ? "rgba(247,212,0,.85)" : "rgba(255,255,255,.12)" }} />
      </div>
    </div>
  );
}

function ScoreboardPanel({ players, scores, label, onReset }: { players: Player[]; scores: ScoreMap; label: string; onReset: () => void }) {
  return (
    <div className="rounded-3xl border border-[rgba(247,212,0,.20)] bg-[#050506]/80 backdrop-blur p-4 shadow-[0_0_0_1px_rgba(0,0,0,.35),0_14px_70px_rgba(0,0,0,.70)]">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-[#f7d400] shadow-[0_0_18px_rgba(247,212,0,.45)]" />
          <div className="font-black tracking-widest text-[#f7d400] text-xs sm:text-sm" style={{ textShadow: "0 0 16px rgba(247,212,0,.28)" }}>
            ZUIPSCORE
          </div>
        </div>
        <button onClick={onReset} className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10">
          <TrashIcon className="h-4 w-4" /> Reset
        </button>
      </div>

      <div className="text-[10px] font-bold tracking-[0.26em] text-white/70">AANTAL {label}</div>

      <div className="mt-3 space-y-2">
        {players.map((p, i) => {
          const c = scores[p.name] ?? 0;
          return (
            <div key={p.name + i} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="min-w-0">
                <div className="text-white font-semibold truncate">{p.name}</div>
                <div className="text-[11px] text-white/60 truncate">{tallyMarks(c) || "—"}</div>
              </div>
              <span className="rounded-full border border-[rgba(247,212,0,.26)] bg-[rgba(247,212,0,.10)] px-3 py-1 text-[12px] font-black text-[rgb(255,241,170)] tabular-nums">
                {c}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 text-[11px] text-white/55">Elke keer dat iemand de hit pakt, komt er een streepje bij.</div>
    </div>
  );
}

function SetupScreen({ initialCount, initialNames, onStart }: { initialCount: number; initialNames: string[]; onStart: (names: string[]) => void }) {
  const [count, setCount] = useState(clamp(initialCount, 2, 12));
  const [names, setNames] = useState<string[]>(() => {
    const base = initialNames.length ? [...initialNames] : DEFAULT_NAMES.slice(0, initialCount);
    while (base.length < count) base.push(`Speler ${base.length + 1}`);
    return base.slice(0, count);
  });

  useEffect(() => {
    setNames((prev) => {
      const copy = [...prev];
      while (copy.length < count) copy.push(`Speler ${copy.length + 1}`);
      return copy.slice(0, count);
    });
  }, [count]);

  const canStart = names.slice(0, count).every((n) => n.trim().length > 0);

  return (
    <div className="min-h-[100vh] w-full bg-black">
      <div className="relative min-h-[100vh] overflow-hidden p-4">
        <GlobalStyles />
        <PubBackground />

        <div className="relative mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#0b0b0d]/78 backdrop-blur overflow-hidden shadow-[0_0_0_1px_rgba(247,212,0,.18),0_12px_80px_rgba(0,0,0,.82)]">
          <KoperbergSign />

          <div className="relative p-5 sm:p-7 pt-20">
            <div className="text-[34px] sm:text-[44px] font-black leading-none text-white">
              Steenwijker Boys <span className="text-[#f7d400]">Drankspel</span>
            </div>
            <div className="text-white/70 mt-2">Vul namen in → start → auto delen stopt bij de hit.</div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4">
              <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="text-sm font-semibold text-white mb-2">Aantal spelers</div>
                <div className="flex items-center gap-2">
                  <button className="h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10" onClick={() => setCount((c) => clamp(c - 1, 2, 12))}>
                    −
                  </button>
                  <div className="w-10 text-center font-semibold tabular-nums text-white">{count}</div>
                  <button className="h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10" onClick={() => setCount((c) => clamp(c + 1, 2, 12))}>
                    +
                  </button>
                </div>
                <div className="text-xs text-white/60 mt-2">2–12 spelers.</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="text-sm font-semibold text-white mb-2">Namen</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: count }).map((_, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-7 text-center text-xs font-bold text-white/70">{i + 1}</div>
                      <input
                        value={names[i] ?? ""}
                        onChange={(e) =>
                          setNames((prev) => {
                            const copy = [...prev];
                            copy[i] = e.target.value;
                            return copy;
                          })
                        }
                        placeholder={`Speler ${i + 1}`}
                        className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-white/35 outline-none focus:ring-2 focus:ring-[rgba(247,212,0,.35)]"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-black bg-[#f7d400] text-black hover:brightness-110 disabled:opacity-50"
                    onClick={() => onStart(names.slice(0, count))}
                    disabled={!canStart}
                  >
                    <PlayIcon className="h-4 w-4" /> Start spel
                  </button>
                  <button
                    className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10"
                    onClick={() => setNames(DEFAULT_NAMES.slice(0, count))}
                  >
                    <RotateCcwIcon className="h-4 w-4" /> Vul standaard
                  </button>
                </div>

                <div className="mt-3 text-xs text-white/55">Je kiest straks: Ruiten 7 (ATJE) of Klaver 8 (HALVE). Bij hit: stop + nieuw pakje.</div>
              </div>
            </div>

            <div className="mt-5 text-xs text-white/45 text-center">Fan-made. Geen officiële Steenwijker Boys site.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsSheet({
  open,
  onClose,
  settings,
  setSettings,
  players,
  onEditNames
}: {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  setSettings: React.Dispatch<React.SetStateAction<Settings>>;
  players: Player[];
  onEditNames: () => void;
}) {
  if (!open) return null;
  const target = getTarget(settings.game);

  return (
    <div className="fixed inset-0 z-[200]">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="absolute left-1/2 top-1/2 w-[92vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-[#0b0b0d]/95 backdrop-blur p-4 shadow-[0_0_0_1px_rgba(247,212,0,.14),0_12px_80px_rgba(0,0,0,.82)]">
        <div className="flex items-center justify-between mb-3">
          <div className="text-base font-black tracking-wide text-white flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 text-[#f7d400]" /> Instellingen
          </div>
          <button className="rounded-2xl border border-white/10 bg-white/5 p-2 text-white hover:bg-white/10" onClick={onClose}>
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
            <div className="text-sm font-semibold text-white mb-2">Kies spel</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSettings((s) => ({ ...s, game: "ruiten7" }))}
                className={
                  "rounded-2xl border p-3 text-left transition " +
                  (settings.game === "ruiten7"
                    ? "border-[rgba(247,212,0,.72)] bg-[rgba(247,212,0,.12)] text-[rgb(255,241,170)]"
                    : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10")
                }
              >
                <div className="text-sm font-black">Ruiten 7</div>
                <div className="text-xs opacity-80">ATJE</div>
              </button>
              <button
                onClick={() => setSettings((s) => ({ ...s, game: "klaver8" }))}
                className={
                  "rounded-2xl border p-3 text-left transition " +
                  (settings.game === "klaver8"
                    ? "border-[rgba(247,212,0,.72)] bg-[rgba(247,212,0,.12)] text-[rgb(255,241,170)]"
                    : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10")
                }
              >
                <div className="text-sm font-black">Klaver 8</div>
                <div className="text-xs opacity-80">HALVE</div>
              </button>
            </div>
            <div className="mt-2 text-xs text-white/60">
              Target: <span className="text-white/85 font-semibold">{target}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Speelmodus</div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSettings((s) => ({ ...s, mode: "auto" }))}
                  className={
                    "rounded-2xl border px-3 py-2 text-sm font-semibold transition " +
                    (settings.mode === "auto"
                      ? "border-[rgba(247,212,0,.72)] bg-[rgba(247,212,0,.12)] text-[rgb(255,241,170)]"
                      : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10")
                  }
                >
                  Auto
                </button>
                <button
                  onClick={() => setSettings((s) => ({ ...s, mode: "manual" }))}
                  className={
                    "rounded-2xl border px-3 py-2 text-sm font-semibold transition " +
                    (settings.mode === "manual"
                      ? "border-[rgba(247,212,0,.72)] bg-[rgba(247,212,0,.12)] text-[rgb(255,241,170)]"
                      : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10")
                  }
                >
                  Handmatig
                </button>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-white/70">
                <div>Deelsnelheid</div>
                <div className="tabular-nums">{settings.dealSpeedMs}ms</div>
              </div>
              <input
                type="range"
                min={250}
                max={2500}
                step={50}
                value={settings.dealSpeedMs}
                onChange={(e) => setSettings((s) => ({ ...s, dealSpeedMs: Number(e.target.value) }))}
                className="mt-2 w-full accent-[#f7d400]"
              />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-white/70">
                <div>Hit-melding vertraging</div>
                <div className="tabular-nums">{settings.hitDelayMs}ms</div>
              </div>
              <input
                type="range"
                min={0}
                max={1200}
                step={50}
                value={settings.hitDelayMs}
                onChange={(e) => setSettings((s) => ({ ...s, hitDelayMs: Number(e.target.value) }))}
                className="mt-2 w-full accent-[#f7d400]"
              />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-white/70">
                <div>Quote blijft staan</div>
                <div className="tabular-nums">{settings.quoteHoldMs}ms</div>
              </div>
              <input
                type="range"
                min={900}
                max={5000}
                step={100}
                value={settings.quoteHoldMs}
                onChange={(e) => setSettings((s) => ({ ...s, quoteHoldMs: Number(e.target.value) }))}
                className="mt-2 w-full accent-[#f7d400]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 p-3 cursor-pointer select-none text-white">
            <span className="text-sm">Geschiedenis</span>
            <input
              type="checkbox"
              checked={settings.showHistory}
              onChange={(e) => setSettings((s) => ({ ...s, showHistory: e.target.checked }))}
              className="h-5 w-5 accent-[#f7d400]"
            />
          </label>

          <div className="rounded-2xl border border-white/10 bg-black/35 p-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold flex items-center gap-2 text-white">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#f7d400]" /> Spelers ({players.length})
              </div>
              <button className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10" onClick={onEditNames}>
                Namen
              </button>
            </div>
            <div className="mt-2 text-xs text-white/60">Duplicaten worden automatisch uniek gemaakt.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HitModal({
  open,
  event,
  game,
  onNewPack,
  onClose
}: {
  open: boolean;
  event: HitEvent | null;
  game: Game;
  onNewPack: () => void;
  onClose: () => void;
}) {
  if (!open || !event) return null;
  const title = event.type === "ATJE" ? "ATJE!" : "HALVE LITER!";
  const sub = game === "ruiten7" ? "Ruiten 7 is gevallen." : "Klaver 8 is gevallen.";

  return (
    <div className="fixed inset-0 z-[220]">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="absolute left-1/2 top-1/2 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[rgba(247,212,0,.22)] bg-[#070708]/95 backdrop-blur p-4 shadow-[0_0_0_1px_rgba(0,0,0,.35),0_22px_120px_rgba(0,0,0,.85)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[#f7d400] font-black tracking-widest text-xs">DE KOPERBERG</div>
            <div className="mt-1 text-[26px] font-black text-white" style={{ textShadow: "0 0 24px rgba(247,212,0,.14)" }}>
              {title}
            </div>
            <div className="text-white/70 text-sm mt-1">{sub}</div>
          </div>
          <button onClick={onClose} className="rounded-2xl border border-white/10 bg-white/5 p-2 text-white hover:bg-white/10" aria-label="Sluit">
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div className="shrink-0">
            <div className="relative w-[86px] h-[124px] rounded-2xl overflow-hidden" style={{ background: "linear-gradient(180deg, #fff3a5 0%, #f7d400 100%)", boxShadow: "0 18px 40px rgba(0,0,0,.65)" }}>
              <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,.22) 0 2px, rgba(255,255,255,.10) 2px 7px)" }} />
              <CardFace card={event.card} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-white font-semibold">Straf voor speler #{event.playerIdx + 1}</div>
            <div className="text-white/70 text-sm">Kaart: {event.card.rank + event.card.suit}</div>
            <div className="mt-2 text-xs text-white/55">Klik op “Nieuw pakje” om weer te delen.</div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 justify-end">
          <button onClick={onClose} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">
            Sluiten
          </button>
          <button onClick={onNewPack} className="rounded-2xl bg-[#f7d400] px-4 py-2 text-sm font-black text-black hover:brightness-110">
            Nieuw pakje
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Main
// ------------------------------------------------------------

export default function SteenwijkerBoysDrankspel() {
  // hydrate
  const loaded = useMemo(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, []);

  const [phase, setPhase] = useState<Phase>((loaded?.phase as Phase) || "setup");
  const [playerNames, setPlayerNames] = useState<string[]>((loaded?.playerNames as string[]) || DEFAULT_NAMES.slice(0, 6));
  const [settings, setSettings] = useState<Settings>((loaded?.settings as Settings) || DEFAULT_SETTINGS);
  const [scores, setScores] = useState<ScoreMap>((loaded?.scores as ScoreMap) || {});

  const [players, setPlayers] = useState<Player[]>(() => makePlayersFromNames(makeUniqueNames(playerNames)));

  const [deck, setDeck] = useState<Card[]>(() => shuffle(makeDeck(), (Date.now() % 2147483647) || 123));
  const [history, setHistory] = useState<Card[]>((loaded?.history as Card[]) || []);
  const [lastCards, setLastCards] = useState<(Card | null)[]>(() => Array(players.length).fill(null));
  const [activeIdx, setActiveIdx] = useState<number>(0);

  const [hitEvent, setHitEvent] = useState<HitEvent | null>(null);
  const [dealAnim, setDealAnim] = useState<DealAnim | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  // refs
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dealIndexRef = useRef<number>(0);
  const dealingRef = useRef(false);
  const lastBubbleAtRef = useRef<number>(0);
  const rotationRef = useRef<number[]>([]);

  const deckRef = useRef<Card[]>(deck);
  const playersRef = useRef<Player[]>(players);
  const settingsRef = useRef<Settings>(settings);
  const hitRef = useRef<HitEvent | null>(hitEvent);

  const target = useMemo(() => getTarget(settings.game), [settings.game]);
  const label = useMemo(() => getLabel(settings.game), [settings.game]);

  useEffect(() => {
    runSelfTestsOnce();
  }, []);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);
  useEffect(() => {
    playersRef.current = players;
  }, [players]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    hitRef.current = hitEvent;
  }, [hitEvent]);

  useEffect(() => {
    setLastCards((prev) => (prev.length === players.length ? prev : Array(players.length).fill(null)));
    if (rotationRef.current.length !== players.length) {
      rotationRef.current = Array(players.length)
        .fill(0)
        .map(() => Math.random() * 10 - 5);
    }
  }, [players.length]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          phase,
          playerNames,
          settings,
          scores,
          history
        })
      );
    } catch {
      // ignore
    }
  }, [phase, playerNames, settings, scores, history]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (hitTimerRef.current) clearTimeout(hitTimerRef.current);
    };
  }, []);

  function stopAuto() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }

  function maybeBubble(playerIdx: number, kind: QuoteKind) {
    const now = Date.now();
    const hold = settingsRef.current.quoteHoldMs;
    if (now - lastBubbleAtRef.current < Math.min(hold - 200, 1600)) return;
    lastBubbleAtRef.current = now;

    const text = pickQuote(kind);
    const id = now;
    setBubble({ id, playerIdx, text });

    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      setBubble((b) => (b && b.id === id ? null : b));
    }, hold);
  }

  function resetRound(withQuote: boolean) {
    stopAuto();
    setRuntimeError(null);

    if (hitTimerRef.current) {
      clearTimeout(hitTimerRef.current);
      hitTimerRef.current = null;
    }

    setHitEvent(null);
    hitRef.current = null;

    dealingRef.current = false;
    dealIndexRef.current = 0;
    setActiveIdx(0);

    const newDeck = shuffle(makeDeck(), (Date.now() % 2147483647) || 321);
    setDeck(newDeck);
    setHistory([]);
    setLastCards(Array(playersRef.current.length).fill(null));

    if (withQuote) maybeBubble(Math.floor(Math.random() * Math.max(1, playersRef.current.length)), "reset");
  }

  function startAuto() {
    setRuntimeError(null);
    if (settingsRef.current.mode !== "auto") return;
    if (hitRef.current) return;
    if (intervalRef.current) return;

    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      try {
        dealOnce();
      } catch (e: any) {
        console.error("[SB] dealOnce crashed", e);
        stopAuto();
        setRuntimeError(String(e?.message ?? e));
      }
    }, settingsRef.current.dealSpeedMs);
  }

  function toggleAuto() {
    if (isRunning) stopAuto();
    else startAuto();
  }

  function isHit(card: Card, game: Game) {
    return card.id === getTarget(game);
  }

  function applyScore(playerIdx: number) {
    const name = playersRef.current[playerIdx]?.name;
    if (!name) return;
    setScores((prev) => ({ ...prev, [name]: (prev[name] ?? 0) + 1 }));
  }

  function showHitAfterDelay(playerIdx: number, card: Card) {
    const delay = settingsRef.current.hitDelayMs;
    const type: HitEvent["type"] = settingsRef.current.game === "ruiten7" ? "ATJE" : "HALVE";

    if (hitTimerRef.current) {
      clearTimeout(hitTimerRef.current);
      hitTimerRef.current = null;
    }

    hitTimerRef.current = setTimeout(() => {
      setHitEvent({ playerIdx, card, type });
      hitRef.current = { playerIdx, card, type };
      applyScore(playerIdx);
      stopAuto();
      maybeBubble(playerIdx, settingsRef.current.game === "ruiten7" ? "hit_r7" : "hit_c8");
    }, delay);
  }

  function dealOnce() {
    setRuntimeError(null);
    if (dealingRef.current) return;
    if (hitRef.current) return;

    const currentPlayers = playersRef.current;
    if (!currentPlayers.length) return;

    const d = deckRef.current;
    if (!d.length) {
      stopAuto();
      maybeBubble(Math.floor(Math.random() * currentPlayers.length), "reset");
      return;
    }

    dealingRef.current = true;

    const playerIdx = dealIndexRef.current % currentPlayers.length;
    dealIndexRef.current += 1;
    setActiveIdx(playerIdx);

    const card = d[0];
    const rest = d.slice(1);
    setDeck(rest);

    maybeBubble(playerIdx, "deal");

    const toPos = seatXY(
      playerIdx,
      currentPlayers.length,
      currentPlayers.length >= 10 ? 30 : currentPlayers.length >= 8 ? 32 : 34,
      currentPlayers.length >= 10 ? 25 : currentPlayers.length >= 8 ? 27 : 29
    );

    const animKey = `${Date.now()}-${Math.random()}`;
    setDealAnim({ key: animKey, card, from: { xPct: 50, yPct: 50 }, to: { xPct: toPos.x, yPct: toPos.y }, stage: "spawn" });

    setTimeout(() => {
      setDealAnim((a) => (a && a.key === animKey ? { ...a, stage: "fly" } : a));
    }, 30);

    const landMs = 380;
    setTimeout(() => {
      setLastCards((prev) => {
        const next = [...prev];
        next[playerIdx] = card;
        return next;
      });
      setHistory((prev) => [card, ...prev].slice(0, 18));

      // suspense: show hit after landing
      if (isHit(card, settingsRef.current.game)) {
        showHitAfterDelay(playerIdx, card);
      }

      dealingRef.current = false;

      setTimeout(() => {
        setDealAnim((a) => (a && a.key === animKey ? null : a));
      }, 320);
    }, landMs);
  }

  function onStartFromSetup(names: string[]) {
    const unique = makeUniqueNames(names);
    setPlayerNames(unique);
    const ps = makePlayersFromNames(unique);
    setPlayers(ps);
    setPhase("game");
    resetRound(false);
  }

  function onEditNames() {
    stopAuto();
    setPhase("setup");
  }

  function resetScores() {
    setScores({});
  }

  // If speed changes while running, restart interval with new speed
  useEffect(() => {
    if (!intervalRef.current) return;
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    setIsRunning(false);
    if (settings.mode === "auto" && !hitRef.current) {
      startAuto();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.dealSpeedMs]);

  if (phase === "setup") {
    return <SetupScreen initialCount={clamp(playerNames.length || 6, 2, 12)} initialNames={playerNames} onStart={onStartFromSetup} />;
  }

  return (
    <div className="min-h-[100vh] w-full bg-black">
      <div className="relative min-h-[100vh] overflow-hidden">
        <GlobalStyles />
        <PubBackground />
        <KoperbergSign />

        <div className="relative mx-auto w-full max-w-6xl px-3 sm:px-5 pt-20 pb-[120px]">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="text-white font-black text-[22px] sm:text-[26px] leading-none">
                {settings.game === "ruiten7" ? "Ruiten 7" : "Klaver 8"} <span className="text-[#f7d400]">Drankspel</span>
              </div>
              <div className="text-white/60 text-xs sm:text-sm mt-1">{ruleText(settings.game)}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs sm:text-sm font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10"
              >
                <SettingsIcon className="h-4 w-4" /> Instellingen
              </button>
              <button
                onClick={onEditNames}
                className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-xs sm:text-sm font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10"
              >
                <RotateCcwIcon className="h-4 w-4" /> Namen
              </button>
            </div>
          </div>

          {runtimeError && (
            <div className="mb-3 w-full rounded-2xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-black">Er ging iets mis</div>
                  <div className="text-red-200/80 break-words">{runtimeError}</div>
                </div>
                <button
                  onClick={() => setRuntimeError(null)}
                  className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-2 text-white hover:bg-white/10"
                  aria-label="Sluit foutmelding"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_.8fr] gap-3 sm:gap-4">
            <div className="relative rounded-3xl border border-white/10 bg-black/40 overflow-hidden shadow-[0_0_0_1px_rgba(247,212,0,.10),0_12px_80px_rgba(0,0,0,.78)]">
              <div className="relative aspect-[1/1] sm:aspect-[16/12] max-h-[72vh]">
                <WoodTable centerText="STW.BOYS" />

                {players.map((p, idx) => (
                  <div key={p.name + idx} className="absolute z-[30]" style={nameTagStyle(idx, players.length)}>
                    <NameTag name={p.name} active={idx === activeIdx} bubble={bubble && bubble.playerIdx === idx ? bubble.text : undefined} />
                  </div>
                ))}

                {players.map((p, idx) => (
                  <div key={p.name + "-card-" + idx} className="absolute z-[25]" style={cardSpotStyle(idx, players.length)}>
                    <CardOnTable card={lastCards[idx] ?? null} rotation={rotationRef.current[idx] ?? 0} />
                  </div>
                ))}

                {/* deck stack in center */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[22]">
                  <div className="relative">
                    <div className="absolute left-1 top-1 opacity-70">
                      <DeckBack />
                    </div>
                    <div className="absolute left-2 top-2 opacity-55">
                      <DeckBack />
                    </div>
                    <DeckBack />
                    <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-[11px] text-white/70 font-semibold">
                      Deck: <span className="tabular-nums">{deck.length}</span>
                    </div>
                  </div>
                </div>

                {/* flying card */}
                {dealAnim && (
                  <div
                    className="absolute z-[60]"
                    style={{
                      left: `${dealAnim.stage === "spawn" ? dealAnim.from.xPct : dealAnim.to.xPct}%`,
                      top: `${dealAnim.stage === "spawn" ? dealAnim.from.yPct : dealAnim.to.yPct}%`,
                      transform: "translate(-50%, -50%)",
                      transition: dealAnim.stage === "fly" ? "left 340ms ease, top 340ms ease" : "none"
                    }}
                  >
                    <div style={{ animation: "sb-fly .36s ease-out" }}>
                      <div
                        className="relative w-[66px] h-[94px] sm:w-[74px] sm:h-[104px] rounded-xl overflow-hidden"
                        style={{ background: "linear-gradient(180deg, #fff3a5 0%, #f7d400 100%)", boxShadow: "0 18px 40px rgba(0,0,0,.65)" }}
                      >
                        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,.22) 0 2px, rgba(255,255,255,.10) 2px 7px)" }} />
                        <CardFace card={dealAnim.card} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <ScoreboardPanel players={players} scores={scores} label={label} onReset={resetScores} />

              {settings.showHistory && (
                <div className="rounded-3xl border border-white/10 bg-black/35 p-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black tracking-widest text-white/75">LAATSTE KAARTEN</div>
                    <div className="text-[11px] text-white/55">Target: {target}</div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {history.length === 0 ? (
                      <div className="text-sm text-white/55">Nog niks gedeeld.</div>
                    ) : (
                      history.slice(0, 10).map((c) => (
                        <div key={c.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-black text-white">
                          {c.rank}
                          <span className={c.color === "red" ? "text-red-400" : "text-white"}> {c.suit}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-3xl border border-white/10 bg-black/35 p-4">
                <div className="text-xs font-black tracking-widest text-white/75">KROEG TIP</div>
                <div className="mt-2 text-sm text-white/70">Zet je telefoon neer, druk op Play en laat de tafel bepalen.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky controls */}
        <div className="fixed left-0 right-0 bottom-0 z-[250] pb-[max(env(safe-area-inset-bottom),12px)]">
          <div className="mx-auto max-w-6xl px-3 sm:px-5">
            <div className="rounded-3xl border border-white/10 bg-[#050506]/85 backdrop-blur px-3 py-3 shadow-[0_0_0_1px_rgba(0,0,0,.35),0_-10px_60px_rgba(0,0,0,.75)]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleAuto}
                    disabled={settings.mode !== "auto" || !!hitEvent}
                    className={
                      "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-black transition " +
                      (settings.mode !== "auto" || hitEvent
                        ? "bg-white/10 text-white/50 cursor-not-allowed"
                        : isRunning
                          ? "bg-white/10 text-white hover:bg-white/15"
                          : "bg-[#f7d400] text-black hover:brightness-110")
                    }
                  >
                    {isRunning ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
                    {isRunning ? "Pauze" : "Play"}
                  </button>

                  <button
                    onClick={dealOnce}
                    disabled={settings.mode !== "manual" || !!hitEvent}
                    className={
                      "inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-black transition " +
                      (settings.mode !== "manual" || hitEvent ? "bg-white/10 text-white/50 cursor-not-allowed" : "bg-white/10 text-white hover:bg-white/15")
                    }
                  >
                    <ShuffleIcon className="h-4 w-4" /> Deel 1
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => resetRound(true)} className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold border border-white/10 bg-white/5 text-white hover:bg-white/10">
                    <RotateCcwIcon className="h-4 w-4" /> Nieuw pakje
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-white/60">
                <div>
                  Modus: <span className="text-white/80 font-semibold">{settings.mode === "auto" ? "Auto" : "Handmatig"}</span>
                </div>
                <div className="tabular-nums">
                  Snelheid: <span className="text-white/80 font-semibold">{settings.dealSpeedMs}ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <SettingsSheet
          open={showSettings}
          onClose={() => setShowSettings(false)}
          settings={settings}
          setSettings={setSettings}
          players={players}
          onEditNames={() => {
            setShowSettings(false);
            onEditNames();
          }}
        />

        <HitModal
          open={!!hitEvent}
          event={hitEvent}
          game={settings.game}
          onNewPack={() => {
            setHitEvent(null);
            resetRound(true);
          }}
          onClose={() => setHitEvent(null)}
        />
      </div>
    </div>
  );
}
