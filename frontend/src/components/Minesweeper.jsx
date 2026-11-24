import { useCallback, useEffect, useRef, useState } from "react";

/* ───────────── theme ───────────── */

const PX = '"Press Start 2P", "Courier New", monospace'; // headings, buttons, numbers
const BODY = '"VT323", "Courier New", monospace'; // readable pixel text

const P = {
  plum: "#2a2438",
  plum2: "#382f4d",
  plum3: "#4d4268",
  cream: "#fdf6e3",
  mint: "#b5ead7",
  pink: "#ffb3c7",
  pinkDeep: "#ff6b8b",
  lav: "#cdb4f6",
  peach: "#ffd6a5",
  sky: "#a8dcf0",
  butter: "#fdf3b0",
  green: "#6be585",
  greenDk: "#2f9e55",
};
const STRIPE = [P.pink, P.peach, P.butter, P.mint, P.sky, P.lav];

const IDLE_MS = 10000;
const FADE_MS = 3000;
const TUNNEL_R = 3;

const CSS = `
@keyframes msShakeA{0%,100%{transform:translate(0,0)}12%{transform:translate(calc(var(--amp,8)*-1px),calc(var(--amp,8)*.5px))}25%{transform:translate(calc(var(--amp,8)*1px),calc(var(--amp,8)*-.7px))}37%{transform:translate(calc(var(--amp,8)*-.8px),calc(var(--amp,8)*-.4px))}50%{transform:translate(calc(var(--amp,8)*.8px),calc(var(--amp,8)*.6px))}62%{transform:translate(calc(var(--amp,8)*-.5px),calc(var(--amp,8)*.3px))}75%{transform:translate(calc(var(--amp,8)*.4px),calc(var(--amp,8)*-.3px))}88%{transform:translate(calc(var(--amp,8)*-.2px),0)}}
@keyframes msShakeB{0%,100%{transform:translate(0,0)}12%{transform:translate(calc(var(--amp,8)*-1px),calc(var(--amp,8)*.5px))}25%{transform:translate(calc(var(--amp,8)*1px),calc(var(--amp,8)*-.7px))}37%{transform:translate(calc(var(--amp,8)*-.8px),calc(var(--amp,8)*-.4px))}50%{transform:translate(calc(var(--amp,8)*.8px),calc(var(--amp,8)*.6px))}62%{transform:translate(calc(var(--amp,8)*-.5px),calc(var(--amp,8)*.3px))}75%{transform:translate(calc(var(--amp,8)*.4px),calc(var(--amp,8)*-.3px))}88%{transform:translate(calc(var(--amp,8)*-.2px),0)}}
.ms-shake-a{animation:msShakeA var(--dur,.5s) linear}
.ms-shake-b{animation:msShakeB var(--dur,.5s) linear}
@keyframes msFlash{from{opacity:.6}to{opacity:0}}
.ms-flash{position:absolute;inset:0;z-index:30;pointer-events:none;background:#ff7a9c;animation:msFlash .45s ease-out forwards}
@keyframes msPop{from{transform:scale(.88);opacity:0}to{transform:scale(1);opacity:1}}
.ms-pop{animation:msPop .25s steps(4) both}
@keyframes msSlide{from{transform:translateY(-24px);opacity:0}to{transform:translateY(0);opacity:1}}
.ms-ach{animation:msSlide .35s steps(5) both}
@keyframes msBrickFall{0%{transform:translate(0,0) rotate(0);opacity:1}80%{opacity:1}100%{transform:translate(var(--dx),320px) rotate(var(--rot));opacity:0}}
.ms-brick-fall{animation:msBrickFall 1.1s ease-in forwards}
`;

/* ───────────── config ───────────── */

const LEVELS = {
  easy: { label: "EASY", rows: 8, cols: 10, mines: 10, time: 60 },
  medium: { label: "MEDIUM", rows: 14, cols: 18, mines: 40, time: 150 },
  hard: { label: "HARD", rows: 20, cols: 24, mines: 99, time: 300 },
};

const MODES = {
  classic: { label: "CLASSIC", desc: "Standard rules. No tricks.", fx: {} },
  blitz: {
    label: "BLITZ",
    desc: "Clear the board before the countdown hits zero.",
    fx: { blitz: true },
  },
  dense: {
    label: "DENSE",
    desc: "50% more mines packed in.",
    fx: { dense: true },
  },
  tripwire: {
    label: "TRIPWIRE",
    desc: "A wrong flag counts as a mine hit.",
    fx: { strict: true },
  },
  amnesia: {
    label: "AMNESIA",
    desc: "Numbers fade 3 seconds after you reveal them.",
    fx: { fade: true },
  },
  parity: {
    label: "PARITY",
    desc: "Numbers only say O (odd) or E (even).",
    fx: { parity: true },
  },
  shifter: {
    label: "SHIFTER",
    desc: "Every 5 digs, a hidden mine moves.",
    fx: { shift: true },
  },
  ironman: {
    label: "IRONMAN",
    desc: "Flags are disabled. Memorize everything.",
    fx: { noFlags: true },
  },
  mirror: {
    label: "MIRROR",
    desc: "Controls swapped: click flags, right-click digs.",
    fx: { mirror: true },
  },
  heartbeat: {
    label: "HEARTBEAT",
    desc: "Dig something every 10 seconds or you freeze.",
    fx: { idle: true },
  },
  tunnel: {
    label: "TUNNEL",
    desc: "You only see numbers near your cursor.",
    fx: { tunnel: true },
  },
};

const HARD_IDS = Object.keys(MODES).filter((k) => k !== "classic");
const CUSTOM_MODS = HARD_IDS.filter((k) => k !== "blitz" && k !== "dense");
const CONFLICTS = [
  ["ironman", "tripwire"],
  ["ironman", "mirror"],
];

const DEFAULT_CUSTOM = {
  rows: 12,
  cols: 16,
  mines: 30,
  health: 3,
  time: 0,
  mods: [],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clash = (a, b) =>
  CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

function rollChaos() {
  for (;;) {
    const a = pick(HARD_IDS);
    const b = pick(HARD_IDS);
    if (a !== b && !clash(a, b)) return [a, b];
  }
}

const mergeFx = (ids) =>
  ids.reduce((acc, id) => ({ ...acc, ...MODES[id].fx }), {});

function resolveConfig(level, mode, custom) {
  if (mode === "custom") {
    const ids = custom.mods.length ? custom.mods : ["classic"];
    const fx = mergeFx(ids);
    if (custom.time > 0) fx.blitz = true;
    return {
      level,
      mode,
      ids,
      fx,
      rows: custom.rows,
      cols: custom.cols,
      mines: Math.min(custom.mines, custom.rows * custom.cols - 9),
      health: custom.health,
      time: custom.time,
    };
  }
  const lv = LEVELS[level];
  const ids = mode === "chaos" ? rollChaos() : [mode];
  const fx = mergeFx(ids);
  return {
    level,
    mode,
    ids,
    fx,
    rows: lv.rows,
    cols: lv.cols,
    mines: fx.dense
      ? Math.min(Math.ceil(lv.mines * 1.5), lv.rows * lv.cols - 10)
      : lv.mines,
    health: 1,
    time: fx.blitz ? lv.time : 0,
  };
}

const NUM = [
  "",
  "#5b8def",
  "#3fae6a",
  "#e8607a",
  "#9b6bd6",
  "#e8923a",
  "#2fb5b0",
  "#6b6b8a",
  "#444258",
];

/* ───────────── achievements ───────────── */

const ACH = [
  { id: "first_dig", name: "FIRST DIG", desc: "Reveal your first tile." },
  { id: "rookie", name: "ROOKIE", desc: "Win on Easy." },
  { id: "veteran", name: "VETERAN", desc: "Win on Medium." },
  { id: "legend", name: "LEGEND", desc: "Win on Hard." },
  { id: "speedy", name: "SPEEDY", desc: "Win Easy in under 30 seconds." },
  { id: "boom", name: "KABOOM", desc: "Hit your first mine." },
  { id: "ouch", name: "OUCH!", desc: "Survive a mine hit." },
  { id: "cascade", name: "AVALANCHE", desc: "Open 30+ tiles with one click." },
  { id: "chord", name: "CHORDER", desc: "Clear around a satisfied number." },
  {
    id: "purist",
    name: "NO FLAGS",
    desc: "Win without placing a single flag.",
  },
  { id: "ironman", name: "IRON WILL", desc: "Win a game with Ironman active." },
  { id: "blitz", name: "BEAT THE CLOCK", desc: "Win a game with a countdown." },
  { id: "chaos", name: "CHAOS TAMER", desc: "Win a Chaos game." },
  { id: "tank", name: "TANK", desc: "Win after taking 2 or more hits." },
  { id: "architect", name: "ARCHITECT", desc: "Win a Custom game." },
  {
    id: "mode_master",
    name: "MODE MASTER",
    desc: "Win using 5 different modes.",
  },
  { id: "regular", name: "REGULAR", desc: "Finish 25 games." },
  { id: "winner10", name: "CHAMPION", desc: "Win 10 games." },
  {
    id: "wall",
    name: "WALL BREAKER",
    desc: "Smash through the brick wall.",
    secret: true,
  },
];

const ACH_KEY = "minesweeper-achievements-v1";
const EMPTY_ACH = {
  unlocked: {},
  stats: { games: 0, wins: 0, hits: 0, wonModes: [] },
};

function loadAch() {
  try {
    const d = JSON.parse(localStorage.getItem(ACH_KEY));
    return {
      unlocked: d?.unlocked || {},
      stats: { ...EMPTY_ACH.stats, ...(d?.stats || {}) },
    };
  } catch {
    return EMPTY_ACH;
  }
}

function saveAch(d) {
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}

function useAchievements(onUnlock) {
  const ref = useRef(null);
  if (ref.current === null) ref.current = loadAch();
  const [data, setData] = useState(ref.current);
  const cb = useRef(onUnlock);
  cb.current = onUnlock;

  const commit = useCallback((next) => {
    ref.current = next;
    setData(next);
    saveAch(next);
  }, []);

  const unlock = useCallback(
    (id) => {
      if (ref.current.unlocked[id]) return;
      commit({
        ...ref.current,
        unlocked: { ...ref.current.unlocked, [id]: Date.now() },
      });
      cb.current?.(id);
    },
    [commit],
  );

  const setStats = useCallback(
    (patch) =>
      commit({ ...ref.current, stats: { ...ref.current.stats, ...patch } }),
    [commit],
  );
  const get = useCallback(() => ref.current, []);

  return { data, unlock, setStats, get };
}

/* ───────────── pixel art ───────────── */

const FLAG_GRID = [
  ".pFF....",
  ".pFFFF..",
  ".pFFFFF.",
  ".pFFFF..",
  ".pFF....",
  ".p......",
  "pppppp..",
  "pppppp..",
];
const MINE_GRID = [
  "....M....",
  ".M..M..M.",
  "..MMMMM..",
  "..MhMMM..",
  "MMMMMMMMM",
  "..MMMMM..",
  "..MMMMM..",
  ".M..M..M.",
  "....M....",
];
const HEART_GRID = [
  ".hh.hh.",
  "hhhhhhh",
  "hhhhhhh",
  ".hhhhh.",
  "..hhh..",
  "...h...",
];
const TROPHY_GRID = [
  "T.TTTT.T",
  "TTTTTTTT",
  ".TTTTTT.",
  "..TTTT..",
  "...TT...",
  "...TT...",
  "..TTTT..",
  ".TTTTTT.",
];
const SPEAKER_GRID = [
  "...S.....",
  "..SS..S..",
  "SSSS...S.",
  "SSSS.S.S.",
  "SSSS.S.S.",
  "SSSS...S.",
  "..SS..S..",
  "...S.....",
];

function PixelIcon({ grid, palette, className = "", style }) {
  const rects = [];
  grid.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (palette[ch])
        rects.push(
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width="1"
            height="1"
            fill={palette[ch]}
          />,
        );
    }),
  );
  return (
    <svg
      viewBox={`0 0 ${grid[0].length} ${grid.length}`}
      className={className}
      style={style}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

const FlagIcon = ({ className, color = P.pinkDeep, pole = P.plum }) => (
  <PixelIcon
    grid={FLAG_GRID}
    palette={{ F: color, p: pole }}
    className={className}
  />
);
const MineIcon = ({ className, body = P.plum2, hi = P.cream }) => (
  <PixelIcon
    grid={MINE_GRID}
    palette={{ M: body, h: hi }}
    className={className}
  />
);
const Heart = ({ color, size = 20 }) => (
  <PixelIcon
    grid={HEART_GRID}
    palette={{ h: color }}
    style={{ width: size * 1.15, height: size }}
  />
);
const Trophy = ({ color, className }) => (
  <PixelIcon grid={TROPHY_GRID} palette={{ T: color }} className={className} />
);

/* ───────────── chiptune sfx ───────────── */

function tone(
  ctx,
  { freq, to, dur = 0.1, type = "square", vol = 0.07, at = 0 },
) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(ctx, { dur = 0.6, vol = 0.3, from = 2500, to = 80 }) {
  const t = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

const SCALE = [523, 587, 659, 784, 880, 1047];

const SOUNDS = {
  tick: (c) => tone(c, { freq: 900, dur: 0.03, vol: 0.05 }),
  reveal: (c) => tone(c, { freq: 520, to: 780, dur: 0.06, vol: 0.07 }),
  cascade: (c, opened = 4) => {
    const steps = Math.min(SCALE.length, 2 + Math.floor(opened / 6));
    for (let i = 0; i < steps; i++)
      tone(c, { freq: SCALE[i], dur: 0.07, vol: 0.06, at: i * 0.04 });
  },
  flag: (c) => {
    tone(c, { freq: 988, dur: 0.05, vol: 0.06 });
    tone(c, { freq: 1319, dur: 0.07, vol: 0.06, at: 0.05 });
  },
  unflag: (c) => tone(c, { freq: 659, to: 330, dur: 0.09, vol: 0.05 }),
  shift: (c) => {
    tone(c, { freq: 300, to: 1000, dur: 0.14, vol: 0.07 });
    tone(c, { freq: 1000, to: 300, dur: 0.14, vol: 0.07, at: 0.14 });
  },
  warn: (c) => tone(c, { freq: 220, dur: 0.07, vol: 0.09 }),
  hit: (c) => {
    noise(c, { dur: 0.35, vol: 0.3, from: 2200, to: 100 });
    tone(c, { freq: 220, to: 60, dur: 0.3, type: "sawtooth", vol: 0.16 });
  },
  boom: (c) => {
    noise(c, { dur: 0.8, vol: 0.38, from: 3000, to: 60 });
    tone(c, { freq: 160, to: 35, dur: 0.7, type: "sawtooth", vol: 0.22 });
  },
  win: (c) => {
    [523, 659, 784, 1047, 1319, 1568].forEach((freq, i) =>
      tone(c, { freq, dur: 0.14, vol: 0.07, at: i * 0.09 }),
    );
  },
  ach: (c) => {
    [659, 880, 1047, 1319].forEach((freq, i) =>
      tone(c, { freq, dur: 0.1, vol: 0.07, at: i * 0.07 }),
    );
  },
  thud: (c, n = 1) => {
    tone(c, {
      freq: 150 - n * 7,
      to: 45,
      dur: 0.14,
      type: "triangle",
      vol: 0.28,
    });
    noise(c, { dur: 0.1, vol: 0.16, from: 900, to: 100 });
  },
  crumble: (c) => {
    noise(c, { dur: 1.3, vol: 0.32, from: 1800, to: 120 });
    tone(c, { freq: 95, to: 38, dur: 1.1, type: "sawtooth", vol: 0.14 });
  },
};

function useSfx(muted) {
  const ctxRef = useRef(null);
  const mutedRef = useRef(muted);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => () => ctxRef.current?.close?.(), []);

  return useCallback((name, arg) => {
    if (mutedRef.current) return;
    try {
      if (!ctxRef.current) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctxRef.current = new AC();
      }
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      SOUNDS[name]?.(ctx, arg);
    } catch {
      /* audio is optional */
    }
  }, []);
}

function useViewport() {
  const [size, setSize] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return size;
}

function useFonts() {
  useEffect(() => {
    if (document.getElementById("ms-fonts")) return;
    const link = document.createElement("link");
    link.id = "ms-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap";
    document.head.appendChild(link);
  }, []);
}

/* ───────────── game logic ───────────── */

function makeBoard(rows, cols) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      exploded: false,
      adjacent: 0,
      at: 0,
    })),
  );
}

function neighbors(r, c, rows, cols) {
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
    }
  }
  return out;
}

function computeAdjacent(b, rows, cols) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      b[r][c].adjacent = b[r][c].mine
        ? 0
        : neighbors(r, c, rows, cols).filter(([a, d]) => b[a][d].mine).length;
    }
  }
}

// First click (and its neighbours) is always safe.
function placeMines(b, rows, cols, mines, safeR, safeC) {
  const banned = new Set(
    [[safeR, safeC], ...neighbors(safeR, safeC, rows, cols)].map(
      ([r, c]) => `${r},${c}`,
    ),
  );
  const pool = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++)
      if (!banned.has(`${r},${c}`)) pool.push([r, c]);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pool.slice(0, mines).forEach(([r, c]) => {
    b[r][c].mine = true;
  });
  computeAdjacent(b, rows, cols);
}

// Shifter: move one hidden, unflagged mine to another hidden, unflagged cell.
function shiftMine(b, rows, cols) {
  const mineCells = [];
  const targets = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = b[r][c];
      if (cell.revealed || cell.flagged) continue;
      (cell.mine ? mineCells : targets).push([r, c]);
    }
  }
  if (!mineCells.length || !targets.length) return false;
  const [mr, mc] = pick(mineCells);
  const [tr, tc] = pick(targets);
  b[mr][mc].mine = false;
  b[tr][tc].mine = true;
  computeAdjacent(b, rows, cols);
  return true;
}

function openFrom(b, r, c, rows, cols) {
  const stack = [[r, c]];
  let opened = 0;
  let hits = 0;
  const now = Date.now();
  while (stack.length) {
    const [cr, cc] = stack.pop();
    const cell = b[cr][cc];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    cell.at = now;
    opened++;
    if (cell.mine) {
      cell.exploded = true;
      hits++;
      continue;
    }
    if (cell.adjacent === 0)
      for (const n of neighbors(cr, cc, rows, cols)) stack.push(n);
  }
  return { opened, hits };
}

const BEST_KEY = "minesweeper-best-v2";

function loadBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY)) || {};
  } catch {
    return {};
  }
}

/* ───────────── small UI pieces ───────────── */

const iconBtn = {
  display: "grid",
  placeItems: "center",
  minWidth: 40,
  height: 40,
  padding: "0 10px",
  border: `3px solid ${P.mint}`,
  background: P.plum3,
  color: P.cream,
  fontFamily: PX,
  fontSize: 12,
  cursor: "pointer",
};

const selectStyle = {
  border: `3px solid ${P.lav}`,
  background: P.plum3,
  color: P.cream,
  fontFamily: PX,
  fontSize: 12,
  padding: "8px 10px",
  outline: "none",
};

function BigBtn({ children, onClick, color = P.green, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="active:translate-y-[3px]"
      style={{
        fontFamily: PX,
        fontSize: 13,
        padding: "12px 16px",
        background: color,
        color: P.plum,
        border: `3px solid ${P.plum}`,
        boxShadow: `4px 4px 0 ${P.pinkDeep}`,
        cursor: "pointer",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, fmt }) {
  return (
    <label className="block">
      <div
        className="mb-1 flex justify-between"
        style={{ fontFamily: PX, fontSize: 12, color: P.mint }}
      >
        <span>{label}</span>
        <span style={{ color: P.butter }}>{fmt ? fmt(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="w-full"
        style={{ accentColor: P.green }}
      />
    </label>
  );
}

function Setup({ custom, onChange, onStart, onBack }) {
  const maxMines = custom.rows * custom.cols - 9;
  const density = Math.round(
    (custom.mines / (custom.rows * custom.cols)) * 100,
  );

  const toggle = (id) => {
    let mods = custom.mods.includes(id)
      ? custom.mods.filter((m) => m !== id)
      : [...custom.mods, id];
    if (!custom.mods.includes(id))
      mods = mods.filter((m) => m === id || !clash(id, m));
    onChange({ mods });
  };

  return (
    <div className="space-y-4 p-4">
      <div style={{ fontFamily: PX, fontSize: 15, color: P.pink }}>
        CUSTOM GAME
      </div>
      <Slider
        label="COLUMNS"
        value={custom.cols}
        min={5}
        max={30}
        onChange={(v) => onChange({ cols: v })}
      />
      <Slider
        label="ROWS"
        value={custom.rows}
        min={5}
        max={24}
        onChange={(v) => onChange({ rows: v })}
      />
      <Slider
        label="MINES"
        value={Math.min(custom.mines, maxMines)}
        min={1}
        max={maxMines}
        onChange={(v) => onChange({ mines: v })}
        fmt={(v) => `${v} (${density}%)`}
      />
      <Slider
        label="HEALTH"
        value={custom.health}
        min={1}
        max={9}
        onChange={(v) => onChange({ health: v })}
      />
      <Slider
        label="TIME LIMIT"
        value={custom.time}
        min={0}
        max={600}
        step={15}
        onChange={(v) => onChange({ time: v })}
        fmt={(v) => (v === 0 ? "OFF" : `${v}S`)}
      />

      <div>
        <div
          className="mb-2"
          style={{ fontFamily: PX, fontSize: 12, color: P.mint }}
        >
          MODIFIERS
        </div>
        <div className="flex flex-wrap gap-2">
          {CUSTOM_MODS.map((id) => {
            const on = custom.mods.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggle(id)}
                title={MODES[id].desc}
                style={{
                  fontFamily: PX,
                  fontSize: 10,
                  padding: "8px 10px",
                  border: `3px solid ${on ? P.green : P.plum3}`,
                  background: on ? P.green : P.plum2,
                  color: on ? P.plum : P.cream,
                  cursor: "pointer",
                }}
              >
                {MODES[id].label}
              </button>
            );
          })}
        </div>
        <p
          className="mt-2"
          style={{ fontFamily: BODY, fontSize: 20, color: P.lav }}
        >
          Hover a modifier to read what it does. Ironman can't combine with
          Tripwire or Mirror.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <BigBtn onClick={onStart}>START</BigBtn>
        <BigBtn onClick={onBack} color={P.lav}>
          BACK
        </BigBtn>
      </div>
    </div>
  );
}

function Trophies({ data, onBack }) {
  const got = ACH.filter((a) => data.unlocked[a.id]).length;
  return (
    <div className="p-4">
      <div
        className="mb-1"
        style={{ fontFamily: PX, fontSize: 15, color: P.butter }}
      >
        TROPHIES {got}/{ACH.length}
      </div>
      <div
        className="mb-3"
        style={{ fontFamily: BODY, fontSize: 24, color: P.mint }}
      >
        WINS {data.stats.wins} · GAMES {data.stats.games} · MINES HIT{" "}
        {data.stats.hits}
      </div>
      <div
        className="grid gap-2 overflow-y-auto pr-1"
        style={{ maxHeight: "min(50vh, 440px)" }}
      >
        {ACH.map((a) => {
          const at = data.unlocked[a.id];
          const hidden = a.secret && !at;
          return (
            <div
              key={a.id}
              className="flex items-center gap-3 p-2"
              style={{
                background: at ? P.plum3 : P.plum2,
                border: `3px solid ${at ? P.butter : P.plum3}`,
                opacity: at ? 1 : 0.75,
              }}
            >
              <Trophy
                color={at ? P.butter : "#6a6185"}
                className="h-8 w-8 shrink-0"
              />
              <div className="min-w-0">
                <div
                  style={{
                    fontFamily: PX,
                    fontSize: 11,
                    color: at ? P.butter : P.cream,
                  }}
                >
                  {hidden ? "???" : a.name}
                </div>
                <div
                  style={{
                    fontFamily: BODY,
                    fontSize: 22,
                    lineHeight: 1.1,
                    color: P.lav,
                  }}
                >
                  {hidden ? "A secret awaits." : a.desc}
                </div>
                {at && (
                  <div
                    style={{ fontFamily: BODY, fontSize: 18, color: P.mint }}
                  >
                    {new Date(at).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <BigBtn onClick={onBack} color={P.lav}>
          BACK
        </BigBtn>
      </div>
    </div>
  );
}

/* ───────────── game ───────────── */

function Game({ onClose }) {
  const [levelKey, setLevelKey] = useState("easy");
  const [modeKey, setModeKey] = useState("classic");
  const [custom, setCustom] = useState(DEFAULT_CUSTOM);
  const [cfg, setCfg] = useState(() =>
    resolveConfig("easy", "classic", DEFAULT_CUSTOM),
  );
  const [view, setView] = useState("game"); // game | setup | trophies
  const [board, setBoard] = useState(() => makeBoard(8, 10));
  const [status, setStatus] = useState("ready"); // ready | playing | won | lost
  const [seconds, setSeconds] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [hp, setHp] = useState(1);
  const [flagMode, setFlagMode] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");
  const [focus, setFocus] = useState(null);
  const [best, setBest] = useState(loadBest);
  const [newBest, setNewBest] = useState(false);
  const [shake, setShake] = useState({ n: 0, amp: 8 });
  const [achToasts, setAchToasts] = useState([]);

  const play = useSfx(muted);
  const vp = useViewport();

  const ach = useAchievements((id) => {
    const key = `${id}-${Date.now()}`;
    setAchToasts((t) => [...t.slice(-2), { key, id }]);
    play("ach");
    setTimeout(() => setAchToasts((t) => t.filter((x) => x.key !== key)), 3800);
  });

  const { rows, cols, mines, fx } = cfg;

  const boardRef = useRef(board);
  const statusRef = useRef(status);
  const hpRef = useRef(1);
  boardRef.current = board;
  statusRef.current = status;

  const startRef = useRef(0);
  const lastActRef = useRef(0);
  const movesRef = useRef(0);
  const warnRef = useRef(null);
  const toastRef = useRef(null);
  const hitsTakenRef = useRef(0);
  const flagsPlacedRef = useRef(0);
  const longPress = useRef({ timer: null, fired: false });

  const canBest = cfg.mode !== "custom";
  const bestKey = `${cfg.level}:${cfg.mode}`;
  const flagsUsed = board.flat().filter((c) => c.flagged).length;
  const explodedCount = board.flat().filter((c) => c.exploded).length;
  const finished = status === "won" || status === "lost";

  // Whole-pixel cell size → no sub-pixel seams between rows.
  const cell = Math.max(
    16,
    Math.min(44, Math.floor(Math.min((vp.w - 48) / cols, (vp.h - 310) / rows))),
  );
  const boardW = cell * cols;
  const frameW = Math.min(vp.w - 24, Math.max(boardW + 24, 440));
  const bevel = Math.max(2, Math.round(cell / 9));

  const flash = (text) => {
    setToast(text);
    clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(""), 1500);
  };
  useEffect(() => () => clearTimeout(toastRef.current), []);

  const doShake = (amp) => setShake((s) => ({ n: s.n + 1, amp }));

  const endLoss = (next, why) => {
    if (statusRef.current === "won" || statusRef.current === "lost") return;
    next.forEach((row) =>
      row.forEach((c) => {
        if (c.mine && !c.flagged) c.revealed = true;
      }),
    );
    if (startRef.current)
      setSeconds(
        Math.min(999, Math.floor((Date.now() - startRef.current) / 1000)),
      );
    statusRef.current = "lost";
    setBoard(next);
    setStatus("lost");
    setReason(why);
    play("boom");
    const st = ach.get().stats;
    ach.setStats({ games: st.games + 1, hits: st.hits + hitsTakenRef.current });
    if (st.games + 1 >= 25) ach.unlock("regular");
  };

  const recordWin = (secs) => {
    const st = ach.get().stats;
    const won = new Set(st.wonModes);
    cfg.ids.forEach((i) => won.add(i));
    const wins = st.wins + 1;
    const games = st.games + 1;
    ach.setStats({
      games,
      wins,
      hits: st.hits + hitsTakenRef.current,
      wonModes: [...won],
    });
    const u = ach.unlock;
    if (cfg.mode === "custom") u("architect");
    else if (cfg.level === "easy") {
      u("rookie");
      if (secs < 30) u("speedy");
    } else if (cfg.level === "medium") u("veteran");
    else if (cfg.level === "hard") u("legend");
    if (cfg.ids.includes("ironman")) u("ironman");
    if (cfg.fx.blitz) u("blitz");
    if (cfg.mode === "chaos") u("chaos");
    if (hitsTakenRef.current >= 2) u("tank");
    if (flagsPlacedRef.current === 0 && !cfg.fx.noFlags) u("purist");
    if (won.size >= 5) u("mode_master");
    if (wins >= 10) u("winner10");
    if (games >= 25) u("regular");
  };

  // Clock, countdown, idle timer
  useEffect(() => {
    if (status !== "playing") return;
    const lose = (why) => {
      if (statusRef.current !== "playing") return;
      endLoss(
        boardRef.current.map((row) => row.map((c) => ({ ...c }))),
        why,
      );
    };
    const id = setInterval(() => {
      const t = Date.now();
      const elapsed = (t - startRef.current) / 1000;
      setSeconds(Math.min(999, Math.floor(elapsed)));
      if (fx.fade || fx.idle) setNow(t);

      if (fx.blitz && elapsed >= cfg.time) return lose("TIME'S UP!");
      if (fx.idle && t - lastActRef.current >= IDLE_MS)
        return lose("YOU FROZE!");

      let remaining = Infinity;
      if (fx.blitz)
        remaining = Math.min(remaining, Math.ceil(cfg.time - elapsed));
      if (fx.idle)
        remaining = Math.min(
          remaining,
          Math.ceil((IDLE_MS - (t - lastActRef.current)) / 1000),
        );
      if (remaining > 5) warnRef.current = null;
      else if (remaining > 0 && remaining !== warnRef.current) {
        warnRef.current = remaining;
        play("warn");
      }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, cfg]);

  useEffect(() => {
    if (!finished) return;
    const id = setTimeout(
      () => setShowResult(true),
      status === "lost" ? 1000 : 500,
    );
    return () => clearTimeout(id);
  }, [finished, status]);

  const newGame = (key = levelKey, mode = modeKey, cust = custom) => {
    const next = resolveConfig(key, mode, cust);
    setLevelKey(key);
    setModeKey(mode);
    setCfg(next);
    setBoard(makeBoard(next.rows, next.cols));
    setStatus("ready");
    statusRef.current = "ready";
    setSeconds(0);
    setHp(next.health);
    hpRef.current = next.health;
    setNewBest(false);
    setShowResult(false);
    setReason("");
    setFocus(null);
    setFlagMode(false);
    setToast("");
    setView("game");
    movesRef.current = 0;
    startRef.current = 0;
    warnRef.current = null;
    hitsTakenRef.current = 0;
    flagsPlacedRef.current = 0;
  };

  const finish = (next, opened, hits, why = "BOOM!") => {
    if (hits > 0) {
      hitsTakenRef.current += hits;
      ach.unlock("boom");
      const left = hpRef.current - hits;
      hpRef.current = Math.max(0, left);
      setHp(hpRef.current);
      if (left <= 0) {
        doShake(18);
        endLoss(next, why);
        return;
      }
      doShake(9);
      play("hit");
      ach.unlock("ouch");
      flash(`-${hits} HP!`);
    }

    lastActRef.current = Date.now();
    if (opened >= 30) ach.unlock("cascade");

    const cleared = next.every((row) => row.every((c) => c.mine || c.revealed));
    if (cleared) {
      next.forEach((row) =>
        row.forEach((c) => {
          if (c.mine && !c.revealed) c.flagged = true;
        }),
      );
      const secs = Math.min(
        999,
        Math.floor((Date.now() - startRef.current) / 1000),
      );
      setSeconds(secs);
      statusRef.current = "won";
      setBoard(next);
      setStatus("won");
      play("win");
      recordWin(secs);
      if (canBest && (!best[bestKey] || secs < best[bestKey])) {
        const updated = { ...best, [bestKey]: secs };
        setBest(updated);
        setNewBest(true);
        try {
          localStorage.setItem(BEST_KEY, JSON.stringify(updated));
        } catch {
          /* ignore */
        }
      }
      return;
    }

    setBoard(next);
    setStatus("playing");
    if (hits === 0) play(opened > 1 ? "cascade" : "reveal", opened);
  };

  const reveal = (r, c) => {
    if (finished) return;
    const next = board.map((row) => row.map((x) => ({ ...x })));
    const target = next[r][c];
    if (target.flagged) return;

    // Click a satisfied number → open the rest around it ("chord")
    if (target.revealed) {
      if (target.mine || target.adjacent === 0) return;
      const around = neighbors(r, c, rows, cols);
      const flags = around.filter(([a, b]) => next[a][b].flagged).length;
      if (flags !== target.adjacent) return;
      let opened = 0;
      let hits = 0;
      for (const [a, b] of around) {
        const res = openFrom(next, a, b, rows, cols);
        opened += res.opened;
        hits += res.hits;
      }
      if (opened) {
        ach.unlock("chord");
        finish(next, opened, hits);
      }
      return;
    }

    if (status === "ready") {
      placeMines(next, rows, cols, mines, r, c);
      startRef.current = Date.now();
      lastActRef.current = Date.now();
      ach.unlock("first_dig");
    }
    const { opened, hits } = openFrom(next, r, c, rows, cols);

    if (!hits && fx.shift) {
      movesRef.current += 1;
      if (movesRef.current % 5 === 0 && shiftMine(next, rows, cols)) {
        play("shift");
        flash("MINES MOVED!");
      }
    }
    finish(next, opened, hits);
  };

  const toggleFlag = (r, c) => {
    if (finished || fx.noFlags) return;
    const target = board[r][c];
    if (target.revealed) return;

    if (fx.strict && !target.flagged) {
      if (status === "ready") {
        flash("DIG FIRST!");
        return;
      }
      if (!target.mine) {
        hitsTakenRef.current += 1;
        ach.unlock("boom");
        const left = hpRef.current - 1;
        hpRef.current = Math.max(0, left);
        setHp(hpRef.current);
        if (left <= 0) {
          doShake(18);
          endLoss(
            board.map((row) => row.map((x) => ({ ...x }))),
            "BAD FLAG!",
          );
        } else {
          doShake(9);
          play("hit");
          ach.unlock("ouch");
          flash("BAD FLAG! -1 HP");
        }
        return;
      }
    }

    if (!target.flagged) flagsPlacedRef.current += 1;
    setBoard((prev) =>
      prev.map((row, i) =>
        i !== r
          ? row
          : row.map((cl, j) =>
              j === c ? { ...cl, flagged: !cl.flagged } : cl,
            ),
      ),
    );
    play(target.flagged ? "unflag" : "flag");
  };

  const handleClick = (r, c) => {
    if (longPress.current.fired) return;
    if (fx.tunnel) setFocus([r, c]);
    if (flagMode !== !!fx.mirror) toggleFlag(r, c);
    else reveal(r, c);
  };

  const handleContextMenu = (event, r, c) => {
    event.preventDefault();
    if (longPress.current.fired) return;
    if (fx.mirror) reveal(r, c);
    else toggleFlag(r, c);
  };

  const handleTouchStart = (r, c) => {
    clearTimeout(longPress.current.timer);
    longPress.current.timer = setTimeout(() => {
      if (fx.mirror) reveal(r, c);
      else toggleFlag(r, c);
      longPress.current.fired = true;
      setTimeout(() => {
        longPress.current.fired = false;
      }, 700);
    }, 400);
  };
  const cancelLongPress = () => clearTimeout(longPress.current.timer);

  const numberVisible = (c, r, col) => {
    if (fx.fade && now - c.at >= FADE_MS) return false;
    if (
      fx.tunnel &&
      focus &&
      (Math.abs(r - focus[0]) > TUNNEL_R || Math.abs(col - focus[1]) > TUNNEL_R)
    )
      return false;
    return true;
  };

  const modeLabel =
    cfg.mode === "custom"
      ? "CUSTOM"
      : cfg.ids.map((id) => MODES[id].label).join(" + ");
  const modeDesc =
    cfg.mode === "custom"
      ? `${cols}x${rows}, ${mines} mines, ${cfg.health} HP${cfg.time ? `, ${cfg.time}s` : ""}. ${cfg.ids
          .filter((i) => i !== "classic")
          .map((i) => MODES[i].desc)
          .join(" ")}`
      : cfg.ids.map((id) => MODES[id].desc).join(" ");
  const timeShown = fx.blitz ? Math.max(0, cfg.time - seconds) : seconds;
  const pulse =
    fx.idle && status === "playing"
      ? Math.max(0, Math.ceil((IDLE_MS - (now - lastActRef.current)) / 1000))
      : null;

  const shakeClass =
    shake.n === 0 ? "" : shake.n % 2 ? "ms-shake-a" : "ms-shake-b";

  return (
    <div className="ms-pop">
      <div
        className={`relative ${shakeClass}`}
        style={{
          width: frameW,
          background: P.plum,
          border: `4px solid ${P.lav}`,
          boxShadow: `0 0 0 4px ${P.plum}, 10px 10px 0 4px rgba(0,0,0,0.45)`,
          color: P.cream,
          "--amp": shake.amp,
          "--dur": shake.amp > 12 ? "0.8s" : "0.5s",
        }}
      >
        {shake.n > 0 && <div key={shake.n} className="ms-flash" />}

        {/* pastel stripe */}
        <div className="flex" style={{ height: 8 }}>
          {STRIPE.map((c) => (
            <div key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>

        {/* achievement toasts */}
        <div className="pointer-events-none absolute inset-x-0 top-16 z-40 flex flex-col items-center gap-2">
          {achToasts.map((t) => {
            const a = ACH.find((x) => x.id === t.id);
            return (
              <div
                key={t.key}
                className="ms-ach"
                style={{
                  background: P.butter,
                  color: P.plum,
                  border: `3px solid ${P.plum}`,
                  boxShadow: `4px 4px 0 ${P.pinkDeep}`,
                  fontFamily: PX,
                  fontSize: 11,
                  padding: "8px 12px",
                }}
              >
                ★ TROPHY: {a?.name}
              </div>
            );
          })}
        </div>

        {/* Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
          style={{ background: P.plum2, borderBottom: `4px solid ${P.plum3}` }}
        >
          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1"
            style={{ fontFamily: PX, fontSize: 12 }}
          >
            <span
              className="flex items-center gap-2"
              title="Mines left"
              style={{ color: P.pink }}
            >
              <FlagIcon className="h-6 w-6" />
              {String(
                Math.max(
                  0,
                  fx.noFlags
                    ? mines - explodedCount
                    : mines - flagsUsed - explodedCount,
                ),
              ).padStart(3, "0")}
            </span>
            <span
              title={fx.blitz ? "Time left" : "Time"}
              style={{ color: P.mint }}
            >
              {fx.blitz ? "LEFT" : "TIME"} {String(timeShown).padStart(3, "0")}
            </span>
            <span
              title="Best time for this level and mode"
              style={{ color: P.butter }}
            >
              BEST{" "}
              {canBest && best[bestKey] != null
                ? String(best[bestKey]).padStart(3, "0")
                : "---"}
            </span>
            {pulse !== null && (
              <span style={{ color: pulse <= 3 ? P.pinkDeep : P.sky }}>
                PULSE {pulse}
              </span>
            )}
            <span className="flex items-center gap-1" title="Health">
              {Array.from({ length: cfg.health }).map((_, i) => (
                <Heart key={i} color={i < hp ? P.pinkDeep : P.plum3} />
              ))}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!fx.noFlags && (
              <button
                type="button"
                title="Flag mode (tap to place flags)"
                aria-pressed={flagMode}
                onClick={() => {
                  setFlagMode((v) => !v);
                  play("tick");
                }}
                style={{ ...iconBtn, background: flagMode ? P.mint : P.plum3 }}
              >
                <FlagIcon
                  className="h-5 w-5"
                  color={flagMode ? P.pinkDeep : P.pink}
                  pole={flagMode ? P.plum : P.cream}
                />
              </button>
            )}
            <button
              type="button"
              title="Trophies"
              onClick={() =>
                setView((v) => (v === "trophies" ? "game" : "trophies"))
              }
              style={iconBtn}
            >
              <Trophy color={P.butter} className="h-5 w-5" />
            </button>
            <button
              type="button"
              title="Toggle sound"
              onClick={() => setMuted((m) => !m)}
              style={iconBtn}
            >
              <PixelIcon
                grid={SPEAKER_GRID}
                palette={{ S: muted ? "#6a6185" : P.mint }}
                className="h-5 w-5"
              />
            </button>
            <button
              type="button"
              title="New game"
              onClick={() => {
                play("tick");
                newGame();
              }}
              style={iconBtn}
            >
              NEW
            </button>
            <button
              type="button"
              title="Close"
              onClick={onClose}
              style={iconBtn}
            >
              X
            </button>
          </div>
        </div>

        {view === "setup" && (
          <Setup
            custom={custom}
            onChange={(patch) =>
              setCustom((c) => {
                const n = { ...c, ...patch };
                n.mines = Math.min(n.mines, n.rows * n.cols - 9);
                return n;
              })
            }
            onStart={() => newGame("custom", "custom", custom)}
            onBack={() => {
              setModeKey(cfg.mode);
              setView("game");
            }}
          />
        )}

        {view === "trophies" && (
          <Trophies data={ach.data} onBack={() => setView("game")} />
        )}

        {view === "game" && (
          <>
            {/* Selectors */}
            <div
              className="flex flex-wrap items-center gap-2 px-3 py-2"
              style={{ background: P.plum2 }}
            >
              {modeKey !== "custom" && (
                <select
                  value={levelKey}
                  onChange={(e) => {
                    play("tick");
                    newGame(e.target.value, modeKey);
                  }}
                  aria-label="Difficulty"
                  style={selectStyle}
                >
                  {Object.entries(LEVELS).map(([key, l]) => (
                    <option key={key} value={key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={modeKey}
                onChange={(e) => {
                  const v = e.target.value;
                  play("tick");
                  if (v === "custom") {
                    setModeKey("custom");
                    setView("setup");
                  } else newGame(levelKey, v);
                }}
                aria-label="Mode"
                style={selectStyle}
              >
                {Object.entries(MODES).map(([key, m]) => (
                  <option key={key} value={key}>
                    {m.label}
                  </option>
                ))}
                <option value="chaos">CHAOS (RANDOM)</option>
                <option value="custom">CUSTOM...</option>
              </select>

              {modeKey === "custom" && (
                <button
                  type="button"
                  onClick={() => setView("setup")}
                  style={{ ...iconBtn, height: 38 }}
                >
                  EDIT
                </button>
              )}
            </div>

            {/* Mode banner */}
            <div
              className="px-3 py-2"
              style={{
                background: "#1d1829",
                borderTop: `4px solid ${P.plum3}`,
                borderBottom: `4px solid ${P.plum3}`,
              }}
            >
              <div
                style={{
                  fontFamily: PX,
                  fontSize: 12,
                  color: P.green,
                  lineHeight: 1.5,
                }}
              >
                &gt; {cfg.mode === "chaos" ? `CHAOS: ${modeLabel}` : modeLabel}
              </div>
              <div
                style={{
                  fontFamily: BODY,
                  fontSize: 22,
                  lineHeight: 1.1,
                  color: P.lav,
                }}
              >
                {modeDesc}
              </div>
            </div>

            {/* Board */}
            <div
              className="relative p-3"
              style={{ background: P.plum }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <div
                className="mx-auto select-none touch-manipulation"
                style={{
                  width: boardW,
                  background: P.plum,
                  display: "grid",
                  gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
                  gridAutoRows: `${cell}px`,
                }}
              >
                {board.map((row, r) =>
                  row.map((cl, c) => {
                    const dark = (r + c) % 2 === 1;
                    let bg;
                    let shadow;
                    if (cl.exploded) {
                      bg = status === "lost" ? "#ff7a9c" : "#ffa6c0";
                      shadow = "inset 0 0 0 1px #e0577d";
                    } else if (cl.revealed) {
                      bg = dark ? "#f3e8d3" : "#fbf3e4";
                      shadow = "inset 0 0 0 1px #e6d9bf";
                    } else {
                      bg = dark ? "#82d996" : "#8fe3a3";
                      shadow = `inset ${bevel}px ${bevel}px 0 #d9ffe3, inset -${bevel}px -${bevel}px 0 #4fae6b`;
                    }

                    const wrongFlag =
                      status === "lost" && cl.flagged && !cl.mine;
                    const showNum =
                      cl.revealed &&
                      !cl.mine &&
                      cl.adjacent > 0 &&
                      numberVisible(cl, r, c);
                    const label = fx.parity
                      ? cl.adjacent % 2
                        ? "O"
                        : "E"
                      : cl.adjacent;
                    const numColor = fx.parity
                      ? cl.adjacent % 2
                        ? NUM[1]
                        : NUM[3]
                      : NUM[cl.adjacent];

                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleClick(r, c)}
                        onContextMenu={(e) => handleContextMenu(e, r, c)}
                        onMouseEnter={() => fx.tunnel && setFocus([r, c])}
                        onTouchStart={() => handleTouchStart(r, c)}
                        onTouchEnd={cancelLongPress}
                        onTouchMove={cancelLongPress}
                        aria-label={`Row ${r + 1}, column ${c + 1}`}
                        className={`flex items-center justify-center p-0 leading-none focus:outline-none ${
                          cl.revealed
                            ? "cursor-default"
                            : "hover:brightness-105"
                        }`}
                        style={{
                          width: cell,
                          height: cell,
                          background: bg,
                          boxShadow: shadow,
                          color: numColor,
                          fontFamily: PX,
                          fontSize: Math.round(cell * 0.5),
                        }}
                      >
                        {cl.flagged ? (
                          wrongFlag ? (
                            <span style={{ color: "#e8607a" }}>X</span>
                          ) : (
                            <FlagIcon className="h-[70%] w-[70%]" />
                          )
                        ) : cl.revealed && cl.mine ? (
                          <MineIcon
                            className="h-[72%] w-[72%]"
                            body={P.plum2}
                            hi={cl.exploded ? P.pink : P.cream}
                          />
                        ) : showNum ? (
                          label
                        ) : null}
                      </button>
                    );
                  }),
                )}
              </div>

              {toast && (
                <div
                  className="pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 whitespace-nowrap"
                  style={{
                    fontFamily: PX,
                    fontSize: 12,
                    padding: "8px 12px",
                    background: P.butter,
                    color: P.plum,
                    border: `3px solid ${P.plum}`,
                    boxShadow: `4px 4px 0 ${P.pinkDeep}`,
                  }}
                >
                  {toast}
                </div>
              )}

              {showResult && (
                <div
                  className="absolute inset-0 z-20 flex items-center justify-center"
                  style={{ background: "rgba(42,36,56,0.8)" }}
                >
                  <div
                    className="ms-pop px-6 py-5 text-center"
                    style={{
                      background: P.cream,
                      border: `4px solid ${P.plum}`,
                      boxShadow: `6px 6px 0 ${status === "won" ? P.green : P.pinkDeep}`,
                      color: P.plum,
                    }}
                  >
                    <h3
                      className="mb-3"
                      style={{ fontFamily: PX, fontSize: 20 }}
                    >
                      {status === "won" ? "YOU WIN!" : "GAME OVER"}
                    </h3>
                    <p
                      style={{
                        fontFamily: BODY,
                        fontSize: 28,
                        lineHeight: 1.1,
                      }}
                    >
                      {status === "won"
                        ? `Time: ${seconds}s`
                        : reason || "BOOM!"}
                    </p>
                    <p
                      style={{
                        fontFamily: BODY,
                        fontSize: 24,
                        color: P.pinkDeep,
                      }}
                    >
                      {status === "won"
                        ? newBest
                          ? "New best time!"
                          : ""
                        : `You survived ${seconds}s`}
                    </p>
                    <div className="mt-4">
                      <BigBtn onClick={() => newGame()}>PLAY AGAIN</BigBtn>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p
              className="hidden px-3 pb-2 text-center sm:block"
              style={{
                fontFamily: BODY,
                fontSize: 20,
                lineHeight: 1.1,
                color: P.lav,
              }}
            >
              Click to dig · Right-click or long-press to flag · Click a number
              to clear around it
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────── secret brick wall + launcher ───────────── */

const WALL_KEY = "minesweeper-wall-broken";
const WALL_HITS = 10;
const WALL_W = 300;
const WALL_H = 76;
const BRICK_W = 30;
const BRICK_H = 19;
const BRICK_COLORS = ["#f4b6a6", "#f0a898", "#f8c3b3"];

const BRICKS = (() => {
  const list = [];
  for (let r = 0; r < 4; r++) {
    const odd = r % 2;
    for (let c = 0; c < 10 + odd; c++) {
      const x0 = c * BRICK_W - odd * (BRICK_W / 2);
      const x = Math.max(0, x0);
      const w = Math.min(WALL_W, x0 + BRICK_W) - x;
      list.push({
        x,
        y: r * BRICK_H,
        w,
        color: BRICK_COLORS[(r * 7 + c * 3) % 3],
        dx: Math.round((Math.random() - 0.5) * 180),
        rot: Math.round((Math.random() - 0.5) * 260),
        delay: Math.round(Math.random() * 450),
        crack: Math.random(),
      });
    }
  }
  return list;
})();

function Launcher({ onOpen }) {
  const [phase, setPhase] = useState(() => {
    try {
      return localStorage.getItem(WALL_KEY) === "1" ? "open" : "wall";
    } catch {
      return "wall";
    }
  });
  const [hits, setHits] = useState(0);
  const [bump, setBump] = useState(0);
  const hitsRef = useRef(0);
  const phaseRef = useRef(phase);
  const wallRef = useRef(null);
  const play = useSfx(false);

  // Clicking anywhere else breaks the streak, so the bricks heal.
  useEffect(() => {
    if (phase !== "wall") return;
    const onDown = (e) => {
      if (wallRef.current && !wallRef.current.contains(e.target)) {
        hitsRef.current = 0;
        setHits(0);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [phase]);

  const smash = () => {
    if (phaseRef.current !== "wall") return;
    const n = hitsRef.current + 1;
    hitsRef.current = n;
    setHits(n);
    setBump((b) => b + 1);
    if (n >= WALL_HITS) {
      phaseRef.current = "falling";
      setPhase("falling");
      play("crumble");
      setTimeout(() => {
        try {
          localStorage.setItem(WALL_KEY, "1");
          const d = loadAch();
          if (!d.unlocked.wall)
            saveAch({ ...d, unlocked: { ...d.unlocked, wall: Date.now() } });
        } catch {
          /* ignore */
        }
        phaseRef.current = "open";
        setPhase("open");
      }, 1700);
    } else {
      play("thud", n);
    }
  };

  const rebuild = () => {
    try {
      localStorage.removeItem(WALL_KEY);
    } catch {
      /* ignore */
    }
    hitsRef.current = 0;
    setHits(0);
    phaseRef.current = "wall";
    setPhase("wall");
  };

  const progress = hits / WALL_HITS;

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="relative" style={{ width: WALL_W, height: WALL_H }}>
        {phase !== "wall" && (
          <div className="ms-pop absolute inset-0 flex items-center justify-center">
            <button
              type="button"
              onClick={onOpen}
              className="inline-flex items-center gap-3 transition-transform hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1"
              style={{
                fontFamily: PX,
                fontSize: 13,
                padding: "14px 18px",
                background: P.green,
                color: P.plum,
                border: `4px solid ${P.plum}`,
                boxShadow: `5px 5px 0 ${P.pink}, 5px 5px 0 2px ${P.plum}`,
                cursor: "pointer",
              }}
            >
              <FlagIcon className="h-7 w-7" color={P.pinkDeep} pole={P.plum} />
              <MineIcon className="h-7 w-7" body={P.plum} hi={P.mint} />
              <span>MINESWEEPER</span>
            </button>
          </div>
        )}

        {phase !== "open" && (
          <button
            ref={wallRef}
            type="button"
            aria-label="Brick wall"
            onClick={smash}
            className={`absolute inset-0 p-0 ${bump > 0 && phase === "wall" ? (bump % 2 ? "ms-shake-a" : "ms-shake-b") : ""}`}
            style={{
              background: phase === "wall" ? "#c98f86" : "transparent",
              border: "none",
              cursor: phase === "wall" ? "pointer" : "default",
              pointerEvents: phase === "wall" ? "auto" : "none",
              boxShadow: phase === "wall" ? `4px 4px 0 ${P.plum}` : "none",
              "--amp": 2 + hits * 0.7,
              "--dur": "0.3s",
              zIndex: 10,
            }}
          >
            {BRICKS.map((b, i) => {
              const cracked = phase === "wall" && b.crack < progress * 0.9;
              return (
                <div
                  key={i}
                  className={phase === "falling" ? "ms-brick-fall" : ""}
                  style={{
                    position: "absolute",
                    left: b.x,
                    top: b.y,
                    width: b.w,
                    height: BRICK_H,
                    background: cracked
                      ? `linear-gradient(135deg, transparent 44%, #6b3b3b 44% 56%, transparent 56%), ${b.color}`
                      : b.color,
                    filter: cracked ? "brightness(0.88)" : "none",
                    boxShadow:
                      "inset 2px 2px 0 rgba(255,255,255,0.4), inset -2px -2px 0 rgba(0,0,0,0.18)",
                    border: "1px solid #c98f86",
                    "--dx": `${b.dx}px`,
                    "--rot": `${b.rot}deg`,
                    animationDelay: `${b.delay}ms`,
                  }}
                />
              );
            })}
          </button>
        )}
      </div>

      {phase === "open" && (
        <button
          type="button"
          onClick={rebuild}
          style={{
            fontFamily: PX,
            fontSize: 9,
            color: "#8a7fa8",
            textDecoration: "underline",
            cursor: "pointer",
          }}
        >
          REBUILD WALL
        </button>
      )}
    </div>
  );
}

/* ───────────── export ───────────── */

function Minesweeper() {
  const [open, setOpen] = useState(false);
  useFonts();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <style>{CSS}</style>
      <Launcher onOpen={() => setOpen(true)} />

      {open && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          style={{
            background: "rgba(30, 24, 42, 0.9)",
            imageRendering: "pixelated",
          }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="flex min-h-full items-center justify-center p-3"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <Game onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

export default Minesweeper;
