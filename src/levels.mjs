/* ---------- levels ---------- */
export const HAND = [
  {
    n: "Flat lines",
    e: [[12, 0]],
    r: [],
    fire: 0,
    tip: "A glitch is sitting straight ahead. Type <b>0</b> and press Fire! The flat line y = 0 goes straight to the right.",
  },
  {
    n: "Two in a row",
    e: [
      [8, 0],
      [20, 0],
    ],
    r: [],
    fire: 0,
    tip: "Two glitches, one behind the other. A single flat shot can hit both: try <b>0</b> again and get a double!",
  },
  {
    n: "Slope: how steep",
    e: [[10, 5]],
    r: [],
    fire: 0,
    tip: "This one is 10 steps right and 5 steps up. Try <b>0.5x</b>: the line climbs half a step for every step across.",
  },
  {
    n: "Slope practice",
    e: [
      [6, 6],
      [20, 5],
    ],
    r: [],
    fire: 0,
    tip: "Slope = up ÷ across. The first glitch is 6 up and 6 across: 6 ÷ 6 = 1, so just type <b>x</b>. Now work out the second one yourself!",
  },
  {
    n: "Steep slopes",
    e: [
      [3, 6],
      [5.5, 11],
    ],
    r: [],
    fire: 0,
    tip: "Slopes can be bigger than 1. <b>2x</b> climbs 2 steps for every 1 across. Both glitches sit on the same line!",
  },
  {
    n: "Going downhill",
    e: [
      [8, -4],
      [16, 4],
    ],
    r: [],
    fire: 0,
    tip: "Going down needs a minus sign. Try <b>-0.5x</b> for the low one. For the high one, slope = up ÷ across = 4 ÷ 16.",
  },
  {
    n: "Downhill practice",
    e: [
      [10, -10],
      [15, -3],
    ],
    r: [],
    fire: 0,
    tip: "Both are downhill. 10 down and 10 across is a slope of −1, so <b>-x</b>. What about 3 down and 15 across?",
  },
  {
    n: "Numbers make heights",
    e: [
      [10, 3],
      [22, 3],
    ],
    r: [],
    fire: 0,
    tip: "A number on its own makes a flat line at that height. Try <b>3</b>: the shot jumps up to y = 3 first, then flies flat.",
  },
  {
    n: "Fractions as slopes",
    e: [[18, 6]],
    r: [[9, 6.5, 2.2]],
    fire: 0,
    tip: "Your first breakable rock! Rocks stop shots. This glitch is 6 up and 18 across. 6 ÷ 18 is one third, so try <b>x/3</b>.",
  },
  {
    n: "Arches (parabolas)",
    e: [[14, 0]],
    r: [[7, 0, 2.5]],
    fire: 0,
    tip: "A rock is right in the way! Lob it like a ball: <b>-0.1x(x-14)</b> makes an arch that lands at x = 14. Rocks crumble a little each time you hit them.",
  },
  {
    n: "Arch practice",
    e: [[20, 0]],
    r: [[10, -1, 3]],
    fire: 0.05,
    tip: "Careful: from now on the glitches fire back! You have 3 hearts. Make an arch that lands at x = 20: <b>-0.05x(x-20)</b>.",
  },
  {
    n: "Line plus arch",
    e: [[16, -4]],
    r: [[8, -2, 2]],
    fire: 0.06,
    tip: "The straight line <b>-0.25x</b> hits the rock. Add an arch to hop over it: <b>-0.25x - 0.08x(x-16)</b>. The arch part is 0 at the cannon and at x = 16, so it only bends the middle.",
  },
  {
    n: "Waves (sine)",
    e: [
      [4.7, 4],
      [14.1, -4],
      [23.6, 4],
    ],
    r: [],
    fire: 0.08,
    tip: "Waves! <b>4sin(x/3)</b> wiggles up and down. One shot can hit all three. The number in front makes the waves taller.",
  },
  {
    n: "Cosine waves",
    e: [
      [6.3, -6],
      [12.6, 0],
      [18.8, -6],
    ],
    r: [],
    fire: 0.1,
    tip: "cos is sin’s twin, but it starts at the top of the wave. <b>3cos(x/2)-3</b> starts at 0, dips to −6, and comes back up.",
  },
  {
    n: "V shapes",
    e: [
      [10, -10],
      [20, 0],
    ],
    r: [],
    fire: 0.1,
    tip: "<b>abs</b> makes a V. <b>abs(x-10)-10</b> dives down to (10, −10), then climbs back up. Both glitches are on it!",
  },
  {
    n: "Stairs",
    e: [
      [4, 0],
      [12, 3],
      [20, 6],
    ],
    r: [],
    fire: 0.12,
    tip: "<b>floor</b> rounds down, which makes steps. <b>3floor(x/8)</b> goes up 3 every 8 steps across. Hit all three!",
  },
];
const TIPS = [
  "From now on every level is new and a bit harder. Arches: <b>-0.05x(x-20)</b> lands at x = 20. Change 20 to move the landing spot, and 0.05 to make it taller.",
  "Your shot always starts at your cannon. If y isn’t 0 when x = 0, the shot first jumps straight up or down to reach the curve, and rocks can block that jump.",
  "Stairs! <b>3floor(x/8)</b> climbs in steps, handy for hopping over rocks.",
  "Mix shapes together: <b>0.3x + 2sin(x)</b> is a wobbly ramp.",
  "V shapes: <b>abs(x-10) - 10</b> dives down to x = 10, then climbs back up.",
  "The aiming line gets shorter on harder levels. Use the coordinates and trust your maths!",
  "Stuck behind rocks? Hit the same spot twice: each hit digs the hole deeper.",
  "cos is sin’s twin: <b>3cos(x)</b> starts at the top of the wave instead of the middle. Try <b>3cos(x)-3</b> so it starts at 0.",
  "Tangent makes cliffs: <b>tan(x/8)</b> climbs slowly, then shoots straight up near x = 12.6. Great for hitting something high up behind a rock.",
  "tanh is a smooth step: <b>5tanh(x-12)+5</b> stays near 0, then rises to 10 around x = 12. Change the 12 to move the step, and the 5s to change its height.",
  "Factorials (!) multiply all the whole numbers up to n: 3! = 1×2×3 = 6. They grow even faster than exponentials, so shrink x first: <b>(x/5)!</b> stays low, then rockets up.",
  "Exponentials grow faster and faster: <b>exp(x/5)-1</b> hugs the ground, then takes off. Logs do the opposite: <b>3log(x+1)</b>.",
];
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const BOSSES = [
  "The Glitch King",
  "Mega Muncher",
  "Count Calculus",
  "Professor Parabola",
  "Baron Von Bug",
  "The Sine Serpent",
  "Queen Quadratic",
  "Lord Logarithm",
];
const near = (p, list, d) =>
  list.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < d + (q[2] || 0));
function bossLevel(L) {
  const bn = L / 5,
    idx = L - bn,
    k = idx - HAND.length,
    R = rng(L * 7919 + 3),
    r = [],
    e = [],
    spots = [];
  let g = 0;
  const nr = bn <= 2 ? 0 : Math.min(bn, 7),
    nm = bn <= 2 ? 0 : Math.min(bn - 2, 4),
    hp = Math.min(3 + (bn >> 1), 8);
  while (r.length < nr && g++ < 800) {
    const rad = 1.4 + R() * 1.8,
      p = [5 + R() * 20, -9 + R() * 18, rad];
    if (Math.hypot(p[0], p[1]) > rad + 3 && !near(p, r, 1)) r.push(p);
  }
  g = 0;
  while (spots.length < hp + 2 && g++ < 2000) {
    const p = [
      Math.round((12 + R() * 15) * 2) / 2,
      Math.round((bn === 1 ? 1 + R() * 8 : -9 + R() * 18) * 2) / 2,
    ];
    if (!near(p, r, 2.4) && !near(p, spots, 4)) spots.push(p);
  }
  g = 0;
  while (e.length < nm && g++ < 800) {
    const p = [
      Math.round((7 + R() * 20) * 2) / 2,
      Math.round((-10 + R() * 20) * 2) / 2,
    ];
    if (!near(p, r, 1.4) && !near(p, e, 3.5) && !near(p, spots, 3.5)) e.push(p);
  }
  const fire =
    bn === 1
      ? 0.03
      : bn === 2
        ? 0.06
        : Math.max(0.12, Math.min(0.85, 0.22 + k * 0.025));
  return {
    n: "BOSS: " + BOSSES[(bn - 1) % BOSSES.length],
    boss: { spots, hp },
    e,
    r,
    fire,
    k,
    tip:
      "Boss level! The boss needs <b>" +
      hp +
      " hits</b>, and after each hit it jumps to a new spot. Read its new coordinates and work out a new function every time. Bosses always fire back." +
      (nm ? " Its little helpers need to go too." : ""),
  };
}
export function levelData(L) {
  let d;
  const isBoss = L % 5 === 0,
    idx = L - Math.floor(L / 5);
  if (isBoss) d = bossLevel(L);
  else if (idx <= HAND.length) d = HAND[idx - 1];
  else {
    const k = idx - HAND.length,
      R = rng(L * 9973 + 7),
      n = Math.min(1 + Math.ceil(k / 3), 6),
      nr = Math.min(1 + (k >> 1), 9),
      e = [],
      r = [];
    let g = 0;
    while (e.length < n && g++ < 800) {
      const p = [
        Math.round((8 + R() * 20) * 2) / 2,
        Math.round((-10 + R() * 20) * 2) / 2,
      ];
      if (e.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 3.5)) e.push(p);
    }
    g = 0;
    while (r.length < nr && g++ < 800) {
      const rad = 1.5 + R() * 2.2,
        p = [3 + R() * 24, -10 + R() * 20];
      if (
        Math.hypot(p[0], p[1]) > rad + 2.5 &&
        e.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > rad + 1.3)
      )
        r.push([p[0], p[1], rad]);
    }
    d = {
      e,
      r,
      fire: Math.min(0.8, 0.12 + k * 0.025),
      tip: TIPS[(k - 1) % TIPS.length],
    };
  }
  return { d, isBoss, idx };
}

// Leave the early lesson curves clear. Later walls grow from alternating edges.
// Reserve every boss destination, including those not occupied at spawn.
export function terrain(level, d) {
  const guard = { x: 1.5, y: -5.5, r: level >= 21 ? 1.25 : 0.95, locked: true };
  const rocks = d.r
    .map(([x, y, r]) => ({ x, y, r }))
    .filter(
      (r) => Math.hypot(r.x - guard.x, r.y - guard.y) > r.r + guard.r + 0.25,
    );
  rocks.push(guard);
  const walls = [];
  const targets = [
    ...d.e.map(([x, y]) => [x, y, 1.15]),
    ...(d.boss?.spots || []).map(([x, y]) => [x, y, 2]),
  ];
  const count = level < 7 ? 0 : level < 21 ? 1 : level < 36 ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const locked =
      level >= 15 && (i === 0 ? level % 3 !== 1 : i === 2 && level >= 46);
    const hp = locked ? Infinity : level < 11 ? 1 : level < 26 ? 2 : 3;
    const height =
      level < 11
        ? 5
        : level < 15
          ? 6
          : level < 21
            ? 7
            : Math.min(16, 9 + Math.floor((level - 21) / 4));
    const preferred =
      level < 21
        ? level === 17 || level === 18
          ? 1
          : -1
        : (level + i) % 2
          ? 1
          : -1;
    const left = [4, 10, 17][i],
      right = [8, 16, 24][i];
    search: for (let h = height; h >= 4; h -= 2) {
      for (const side of [preferred, -preferred]) {
        for (let x = left; x <= right; x += 0.5) {
          const y = side * (12 - h / 2),
            w = 1.1;
          const overlaps = (a, b, r) =>
            Math.hypot(
              Math.max(0, Math.abs(a - x) - w / 2),
              Math.max(0, Math.abs(b - y) - h / 2),
            ) <
            r + 0.25;
          if (
            targets.some((p) => overlaps(...p)) ||
            rocks.some((r) => overlaps(r.x, r.y, r.r))
          )
            continue;
          walls.push({ x, y, w, h, hp, locked });
          break search;
        }
      }
    }
  }
  return { rocks, walls };
}
