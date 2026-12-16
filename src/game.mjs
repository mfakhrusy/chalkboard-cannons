import { graphScale } from "./math.mjs";
import { HAND, levelData, terrain } from "./levels.mjs";
import {
  X0,
  X1,
  Y0,
  Y1,
  trace,
  solid,
  resolve,
  impact,
  playerShot,
} from "./physics.mjs";
import { audio, SFX } from "./audio.mjs";
import { record, stars } from "./ratings.mjs";
const $ = (id) => document.getElementById(id);

let wide = true;
try {
  wide = localStorage.getItem("chalkCannons.scale") !== "classic";
} catch {}
let graph = graphScale(wide);
$("scale").value = wide ? "wide" : "classic";
const wideTip =
  "Start at (−60, 0). Each grid square is 4 units. Use 0 for a flat shot. Try <b>30sech(x+40)</b> for a peak at (−40, 30).";
const cv = $("cv"),
  ctx = cv.getContext("2d"),
  terr = document.createElement("canvas"),
  tctx = terr.getContext("2d");
const CHALK = "#eef0ea",
  YEL = "#ffd84d",
  PINK = "#ff7eb0",
  BOARD = "#23292c";
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let W = 1,
  H = 1,
  DPR = 1;
/* camera: V is what's on screen, VT is where it is gliding to. Shots that hit something off the top or bottom make it zoom out (up to ZMAX times). */
const V = { x0: X0, x1: X1, y0: Y0, y1: Y1 },
  VT = { ...V },
  YMAX = 35,
  ZMAX = 3;
const sx = (x) => ((x - V.x0) / (V.x1 - V.x0)) * W,
  sy = (y) => ((V.y1 - y) / (V.y1 - V.y0)) * H,
  U = () => W / (V.x1 - V.x0);
function camHome(snap) {
  Object.assign(VT, { x0: X0, x1: X1, y0: Y0, y1: Y1 });
  if (snap) Object.assign(V, VT);
}
function camFit(lo, hi) {
  lo = Math.min(lo - 1.5, Y0);
  hi = Math.max(hi + 1.5, Y1);
  const z = Math.min(ZMAX, Math.max(1, (hi - lo) / (Y1 - Y0))),
    c = (lo + hi) / 2,
    h = ((Y1 - Y0) * z) / 2;
  Object.assign(VT, {
    x0: X0 * z,
    x1: X0 * z + (X1 - X0) * z,
    y0: c - h,
    y1: c + h,
  });
}

const S = {
  level: 1,
  score: 0,
  levelStart: 0,
  hearts: 3,
  enemies: [],
  rocks: [],
  walls: [],
  craters: [],
  trails: [],
  fx: [],
  anim: null,
  busy: false,
  shots: 0,
  next: 0,
  flash: 0,
  hov: null,
  pf: null,
  ang: 0,
};
function build(L) {
  const { d, isBoss, idx } = levelData(L);
  S.playerShots = 0;
  S.par = d.e.length + (d.boss?.hp || 0);
  $("goal").textContent =
    "★★★  " +
    S.par +
    " shot" +
    (S.par === 1 ? "" : "s") +
    " or fewer · full hearts";
  const best = record(L, 0);
  $("best").textContent = best ? "Best " + "★".repeat(best) : "";
  camHome(true);
  Object.assign(S, {
    level: L,
    levelStart: S.score,
    hearts: 3,
    craters: [],
    trails: [],
    fx: [],
    anim: null,
    busy: false,
    shots: 0,
    next: 0,
    flash: 0,
    isBoss,
    lastLesson: !isBoss && idx === HAND.length,
  });
  S.enemies = d.e.map(([x, y]) => ({
    x,
    y,
    alive: true,
    ph: Math.random() * 6,
    r: 0.85,
  }));
  if (d.boss) {
    const [x, y] = d.boss.spots[0];
    S.enemies.unshift({
      x,
      y,
      alive: true,
      ph: 0,
      r: 1.7,
      boss: true,
      hp: d.boss.hp,
      max: d.boss.hp,
      spots: d.boss.spots,
      si: 0,
      hit: 0,
    });
  }
  Object.assign(S, terrain(L, d));
  $("obstacles").textContent = S.walls.length
    ? "Red aim cancels all hits. Locks are permanent. Numbers show hits left."
    : "Red aim cancels all hits. Locked rocks never break.";
  S.skill = d.fire;
  const kk = idx - HAND.length;
  S.labels = kk <= 4;
  S.pvLen = kk <= 3 ? 99 : Math.max(5, Math.round(30 - (kk - 3) * 1.5));
  $("tt").textContent = "Level " + L + ": " + (d.n || "Mixed practice");
  S.hint = 0;
  $("hintOut").textContent = "";
  $("tip").innerHTML =
    (wide ? wideTip : d.tip) +
    (kk > 0
      ? '<br><br><span class="small">Aiming line: ' +
        (S.pvLen >= 32 ? "full" : "first " + graph.y(S.pvLen) + " units") +
        ".</span>"
      : "");
  drawTerrain();
  hud();
  say("");
  updatePreview();
}
function hud() {
  $("shots").textContent = S.playerShots;
  $("lv").textContent = S.level;
  $("sc").textContent = S.score;
  $("hearts").innerHTML = [0, 1, 2]
    .map((i) => '<span class="' + (i < S.hearts ? "" : "gone") + '">♥</span>')
    .join("");
  $("hearts").setAttribute("aria-label", S.hearts + " hearts left");
}
function save() {
  try {
    localStorage.setItem(
      "chalkCannons.v1",
      JSON.stringify({ level: S.level, score: S.score }),
    );
  } catch (e) {}
}
function say(t, err) {
  const m = $("msg");
  m.textContent = t;
  m.className = "msg" + (err ? " err" : "");
}

function play(pts, col, ev, done) {
  S.anim = {
    pts: pts.slice(0, ev.stop + 1),
    col,
    ev,
    i: 0,
    done,
    wait: RM ? 0 : Math.abs(VT.y1 - V.y1) > 0.5 ? 24 : 0,
    src:
      col === YEL
        ? $("fx")
            .value.trim()
            .replace(/^y\s*=\s*/i, "")
        : "",
  };
}
function fire() {
  if (S.busy || !$("ov").hidden) return;
  let f;
  try {
    f = graph.compile($("fx").value);
  } catch (err) {
    say(err.message, true);
    return;
  }
  if (!isFinite(f(0))) {
    say(
      "That function has no value at the starting point, so the shot can’t leave the cannon. Try another.",
      true,
    );
    return;
  }
  const { pts, ev, zoom } = playerShot(S, f, graph.unit, YMAX);
  if (zoom) {
    const last = ev.block ? ev.stop : ev.kills.at(-1).i;
    let lo = 0,
      hi = 0;
    for (let i = 0; i <= last; i++) {
      const y = pts[i][1];
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    camFit(lo, hi);
  }
  S.playerShots++;
  hud();
  S.busy = true;
  lock(true);
  say("");
  audio();
  SFX.fire();
  play(pts, YEL, ev, (A) => {
    if (zoom) setTimeout(camHome, 900);
    const k = ev.kills.length;
    const bk = ev.kills.find((q) => q.boss),
      B = S.enemies.find((e) => e.boss);
    if (bk) {
      S.score += 150 + (B.alive ? 0 : 500) + (k - 1) * 100;
      say(
        B.alive
          ? "Boss hit! +150. It has " +
              B.hp +
              " of " +
              B.max +
              " hearts left, and it jumped to (" +
              graph.x(B.x) +
              ", " +
              graph.y(B.y) +
              ")!"
          : "You beat the boss! +650",
      );
    } else if (k) {
      const bonus = k > 1 ? (k - 1) * 100 * k : 0;
      S.score += k * 100 + bonus;
      say(
        k > 1
          ? (k === 2
              ? "Double hit!"
              : k === 3
                ? "Triple hit!"
                : k + " in one shot!") +
              " +" +
              (k * 100 + bonus)
          : "Hit! +100",
      );
    } else {
      if (ev.block) {
        const o = ev.block.obstacle;
        const outcome = o.locked
          ? "Locked " + (o.w ? "wall" : "rock") + ". Aim around it."
          : o.w
            ? o.hp
              ? "Wall needs " +
                o.hp +
                " more hit" +
                (o.hp === 1 ? "" : "s") +
                "."
              : "Wall broken! The way is clear."
            : "Rock chipped. Try the opening.";
        say("Shot blocked — no points. " + outcome, true);
      } else say("Missed! " + coach(f));
    }
    if (k) {
      const e = ev.kills[0],
        dx = e.x;
      say(
        $("msg").textContent +
          "  Check: when x = " +
          graph.x(dx) +
          ", your y = " +
          r2(graph.y(f(dx))) +
          ", and the " +
          (e.boss ? "boss" : "glitch") +
          " was at y = " +
          graph.y(e.y) +
          ".",
      );
    }
    hud();
    if (S.enemies.every((e) => !e.alive)) {
      setTimeout(win, 500);
      return;
    }
    if (S.skill > 0) setTimeout(enemyTurn, 700);
    else {
      S.busy = false;
      lock(false);
    }
  });
}
function aim(e) {
  const R = Math.random,
    mk = (a, b, c, k) => (x) => {
      const u = e.x - x;
      return e.y + a * u + b * u * u + c * Math.sin(k * u);
    };
  const a0 = -e.y / e.x;
  let best = [a0, 0, 0, 1],
    bd = 1e9;
  for (let i = 0; i < 180 && bd > 0.4; i++) {
    const p = [
        i ? a0 + (R() - 0.5) * 2.4 : a0,
        i > 20 ? (R() - 0.5) * 0.08 : 0,
        i > 100 ? (R() - 0.5) * 6 : 0,
        0.2 + R() * 0.8,
      ],
      f = mk(...p);
    let md = 1e9;
    for (let x = e.x; x >= X0; x -= 0.1) {
      const y = f(x);
      if (!isFinite(y) || y < Y0 || y > Y1 || solid(S, x, y)) break;
      md = Math.min(md, Math.hypot(x, y));
      if (md < 0.4) break;
    }
    if (md < bd) {
      bd = md;
      best = p;
    }
  }
  const sd = (1 - S.skill) * 6 * Math.pow(0.85, S.shots++),
    g = (R() + R() + R() - 1.5) * 2;
  best[0] += (g * sd) / e.x;
  return mk(...best);
}
function enemyTurn() {
  const alive = S.enemies.filter((e) => e.alive),
    e = alive[S.next++ % alive.length];
  e.shoot = 1;
  say("A glitch fires back…");
  SFX.enemyFire();
  const pts = trace(aim(e), e.x, X0 - 0.5, e.y),
    ev = resolve(S, pts, false);
  play(pts, PINK, ev, () => {
    if (ev.hitMe) {
      S.hearts--;
      S.flash = 1;
      hud();
      if (S.hearts <= 0) {
        setTimeout(lose, 500);
        return;
      }
      say("Ouch! You lost a heart. Your turn.", true);
    } else say("The glitch missed! Your turn.");
    S.busy = false;
    lock(false);
  });
}
const r2 = (v) => Math.round(v * 100) / 100;
function coach(f) {
  let best = null,
    bd = 1e9;
  for (const e of S.enemies)
    if (e.alive) {
      const y = f(e.x);
      if (isFinite(y) && Math.abs(y - e.y) < bd) {
        bd = Math.abs(y - e.y);
        best = [e, y];
      }
    }
  if (!best) return "Try a different curve.";
  if (wide) {
    const [e, y] = best;
    return (
      "At x = " +
      graph.x(e.x) +
      ", your curve gives " +
      r2(graph.y(y)) +
      ". Aim for y = " +
      graph.y(e.y) +
      "."
    );
  }
  const [e, y] = best,
    d = r2(Math.abs(e.y - y));
  if (d < 0.9)
    return (
      "Your curve does pass the glitch at x = " +
      e.x +
      ", but something blocked the shot first."
    );
  return (
    "When x = " +
    e.x +
    ", your curve is at y = " +
    r2(y) +
    ", but the glitch is at y = " +
    e.y +
    ". That is " +
    d +
    " too " +
    (y < e.y ? "low" : "high") +
    "."
  );
}
function clearPath(f, xe) {
  const { ev } = playerShot(S, f, graph.unit, YMAX);
  if (ev.block) return false;
  for (let x = 0; x <= xe; x += 0.05) {
    const y = f(x);
    if (!isFinite(y) || solid(S, x, y)) return false;
  }
  return true;
}
function hint() {
  const al = S.enemies.filter((e) => e.alive).sort((a, b) => a.x - b.x);
  if (!al.length) return;
  S.hint++;
  if (wide) {
    const e = al[0],
      x = graph.x(e.x),
      y = graph.y(e.y);
    $("hintOut").textContent =
      "Target (" +
      x +
      ", " +
      y +
      "). " +
      (clearPath((u) => (u * e.y) / e.x, e.x)
        ? "Try " + (y ? y + "(x+60)/" + (x + 60) : "0") + "."
        : "Try a curve around the obstacle. Only unlocked obstacles break.");
    return;
  }
  let out = "";
  for (const e of al) {
    const m = e.y / e.x,
      ms = r2(m),
      dir = e.y >= 0 ? "up" : "down";
    if (clearPath((x) => m * x, e.x)) {
      out = !e.y
        ? "This glitch is level with your cannon (y = " +
          e.y +
          "). A flat line works: try  y = 0."
        : S.hint < 2
          ? "Look at the glitch at (" +
            e.x +
            ", " +
            e.y +
            "). It is " +
            Math.abs(e.y) +
            " " +
            dir +
            " and " +
            e.x +
            " across. Slope = up ÷ across. What is " +
            e.y +
            " ÷ " +
            e.x +
            "? Tap the hint again for the answer."
          : e.y +
            " ÷ " +
            e.x +
            " ≈ " +
            ms +
            ", so try  y = " +
            ms +
            "x  (or exactly  y = " +
            e.y +
            "x/" +
            e.x +
            ").  Check: " +
            ms +
            " × " +
            e.x +
            " ≈ " +
            r2(ms * e.x) +
            ", close to " +
            e.y +
            " ✓";
      break;
    }
    for (const h of [
      0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.25, -0.25, 0.4, -0.4,
    ])
      if (clearPath((x) => m * x + h * x * (e.x - x), e.x)) {
        out =
          S.hint < 2
            ? "A straight line to (" +
              e.x +
              ", " +
              e.y +
              ") is blocked. Add a bump! x(" +
              e.x +
              "-x) is 0 at the cannon and 0 at x = " +
              e.x +
              ", and bulges in between. Tap again for the answer."
            : "Try  y = " +
              ms +
              "x " +
              (h < 0 ? "- " : "+ ") +
              Math.abs(h) +
              "x(" +
              e.x +
              "-x).  The " +
              ms +
              "x part aims at the glitch, and the bump bends " +
              (h > 0 ? "over" : "under") +
              " the rock.";
        break;
      }
    if (out) break;
  }
  $("hintOut").textContent =
    out ||
    "Try a different curve. Aim around locks or break through an unlocked obstacle.";
}
const BOOK = [
  ["x", "A straight line. Up 1 for every 1 across."],
  ["0.5x", "The number in front is the slope: how steep."],
  ["-x", "A minus sign flips it downhill."],
  ["3", "Just a number makes a flat line. The shot jumps up to 3 first."],
  ["x^2/10", "A U shape (parabola). Gets steeper and steeper."],
  ["-0.1x(x-14)", "An arch that lands back on 0 at x = 14."],
  ["x^3/400", "A cubic: flat at first, then shoots up fast."],
  ["3sin(x)", "Waves. The 3 sets how tall they are."],
  [
    "3cos(x)",
    "The same wave, but it starts at the top (y = 3), so the shot jumps up first.",
  ],
  ["sin(x/4)*6", "Dividing x stretches the wave: longer, slower waves."],
  [
    "tan(x/8)",
    "Tangent: rises slowly, then rockets up to a cliff near x = 12.6.",
  ],
  ["-tan(x/8)", "The same tangent flipped: a steep dive."],
  ["abs(x-8)", "A V shape with its corner at x = 8."],
  ["sqrt(x)", "Climbs fast at first, then slows down."],
  ["cbrt(x)*2", "Cube root: like sqrt, but gentler."],
  ["4log(x+1)", "Logarithm: climbs, but slower and slower."],
  ["exp(x/6)-1", "Exponential: grows faster and faster, like doubling."],
  ["4atan(x-10)", "An S-step: flat, a smooth jump at x = 10, flat again."],
  [
    "5tanh(x-10)+5",
    "Hyperbolic tangent: a sharper S-step that rises from 0 to 10 around x = 10.",
  ],
  ["5tanh(x/4)", "tanh climbs, then levels off at 5 and never goes higher."],
  [
    "6sech((x-10)/2)",
    "Hyperbolic secant makes a bell. It peaks at (10, 6) and approaches zero on both sides.",
  ],
  ["cosh(x/4)-1", "cosh: a U shape like a hanging chain."],
  ["2floor(x/5)", "Stairs: jumps up 2 every 5 steps."],
  [
    "(x/4)!",
    "Factorial: 4! = 1×2×3×4 = 24. Grows super fast! Between whole numbers it’s a smooth curve.",
  ],
  [
    "floor(x/4)!",
    "Factorial stairs: 1, 1, 2, 6… each step much taller than the last.",
  ],
  ["3sign(x-12)", "A sudden cliff at x = 12: from -3 up to 3."],
];

function renderBook() {
  const examples = wide
    ? [
        ["sech(x+40)30", "A narrow bell at (−40, 30)."],
        ["30sech((x+40)/5)", "A wider bell with the same peak."],
        ["0", "A flat line along the horizontal axis."],
        [
          "0.5(x+60)",
          "Start at the cannon and rise one unit for every two across.",
        ],
        ["12sin((x+60)/6)", "A wave that starts at the cannon."],
        ["-0.01(x+60)(x-60)", "An arch peaking at (0, 36)."],
        ...BOOK.map(([f, t]) => [
          "4*(" + f.replace(/x(?!p)/g, "((x+60)/4)") + ")",
          "Classic shape scaled to Wide: " + f,
        ]),
      ]
    : BOOK;
  $("book").innerHTML = examples
    .map(
      ([f, t]) =>
        '<button type="button" data-f="' +
        f +
        '"><code>y = ' +
        f +
        "</code><span>" +
        t +
        "</span></button>",
    )
    .join("");
}
renderBook();
$("scale").addEventListener("change", () => {
  wide = $("scale").value === "wide";
  graph = graphScale(wide);
  try {
    localStorage.setItem("chalkCannons.scale", $("scale").value);
  } catch {}
  S.trails = [];
  S.hint = 0;
  $("hintOut").textContent = "";
  $("tip").innerHTML = wide ? wideTip : levelData(S.level).d.tip;
  renderBook();
  updatePreview();
  say("");
});
$("book").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  $("fx").value = b.dataset.f;
  $("pv").checked = true;
  updatePreview();
  $("fx").focus();
  say("That’s the dotted line on the board. Press Fire to try it!");
});
$("hintB").addEventListener("click", hint);
function lock(b) {
  $("scale").disabled = b;
  $("fire").disabled = b;
  if (!b) $("fx").focus({ preventScroll: true });
}
function poof(x, y, col, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7,
      s = 0.03 + Math.random() * 0.12;
    S.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col });
  }
}

/* ---------- overlays ---------- */
function ov(t, p, btns) {
  $("ovT").textContent = t;
  $("ovP").textContent = p;
  const b = $("ovB");
  b.innerHTML = "";
  btns.forEach(([txt, fn, alt]) => {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = txt;
    if (alt) el.className = "alt";
    el.onclick = () => {
      $("ov").hidden = true;
      fn();
    };
    b.appendChild(el);
  });
  $("ov").hidden = false;
  b.firstChild.focus();
}

function win() {
  const L = S.level;
  if (!S.isBoss) SFX.win();
  const rating = stars(S.playerShots, S.par, S.hearts);
  record(L, rating);
  S.level = L + 1;
  save();
  S.level = L;
  const next =
    (L + 1) % 5 === 0 ? "Boss next!" : S.lastLesson ? "Lessons complete!" : "";
  ov(
    "Level " + L + " cleared!",
    "★".repeat(rating) +
      "☆".repeat(3 - rating) +
      " · " +
      S.playerShots +
      (S.playerShots === 1 ? " shot" : " shots") +
      " · Score " +
      S.score +
      " " +
      next,
    [
      [
        "Next level",
        () => {
          $("fx").value = "";
          build(L + 1);
          lock(false);
        },
      ],
      [
        "Replay",
        () => {
          S.score = S.levelStart;
          build(L);
          lock(false);
        },
        true,
      ],
    ],
  );
}
function lose() {
  ov(
    "Out of hearts",
    "Those glitches got lucky. The rocks are back in place, so try that level again.",
    [
      [
        "Try again",
        () => {
          S.score = S.levelStart;
          build(S.level);
          lock(false);
        },
      ],
    ],
  );
}

/* ---------- drawing ---------- */
function resize() {
  const r = cv.getBoundingClientRect();
  DPR = Math.min(2, devicePixelRatio || 1);
  W = Math.max(1, r.width);
  H = Math.max(1, r.height);
  for (const c of [cv, terr]) {
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
  }
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawTerrain();
}
function drawTerrain() {
  tctx.clearRect(0, 0, W, H);
  const u = U();
  for (const r of S.rocks) {
    const g = tctx.createRadialGradient(
      sx(r.x) - r.r * u * 0.35,
      sy(r.y) - r.r * u * 0.4,
      r.r * u * 0.1,
      sx(r.x),
      sy(r.y),
      r.r * u,
    );
    g.addColorStop(0, "#8796a1");
    g.addColorStop(1, "#46515a");
    tctx.fillStyle = g;
    tctx.beginPath();
    tctx.arc(sx(r.x), sy(r.y), r.r * u, 0, 7);
    tctx.fill();
    tctx.strokeStyle = "rgba(238,240,234,.55)";
    tctx.lineWidth = 2;
    tctx.stroke();
    tctx.strokeStyle = "rgba(238,240,234,.18)";
    tctx.lineWidth = 1.5;
    tctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + r.x;
      tctx.moveTo(
        sx(r.x + Math.cos(a) * r.r * 0.3),
        sy(r.y + Math.sin(a) * r.r * 0.3),
      );
      tctx.lineTo(
        sx(r.x + Math.cos(a) * r.r * 0.65),
        sy(r.y + Math.sin(a + 0.3) * r.r * 0.65),
      );
    }
    tctx.stroke();
  }
  tctx.globalCompositeOperation = "destination-out";
  for (const c of S.craters) {
    tctx.beginPath();
    tctx.arc(sx(c.x), sy(c.y), c.r * u, 0, 7);
    tctx.fill();
  }
  tctx.globalCompositeOperation = "source-over";
  for (const r of S.rocks) if (r.locked) badge(r);
  for (const wall of S.walls) {
    if (wall.hp <= 0) continue;
    const x = sx(wall.x - wall.w / 2),
      y = sy(wall.y + wall.h / 2),
      w = wall.w * u,
      h = wall.h * u;
    tctx.save();
    tctx.fillStyle = wall.locked ? "#52667a" : "#b06748";
    tctx.strokeStyle = wall.locked ? "#b4ddff" : "#ffce9f";
    tctx.lineWidth = 1.5;
    tctx.fillRect(x, y, w, h);
    tctx.strokeRect(x, y, w, h);
    tctx.beginPath();
    for (let row = 1; row * u * 0.65 < h; row++) {
      const top = y + row * u * 0.65;
      tctx.moveTo(x, top);
      tctx.lineTo(x + w, top);
      if (row % 2) {
        tctx.moveTo(x + w / 2, top);
        tctx.lineTo(x + w / 2, top - u * 0.65);
      }
    }
    tctx.stroke();
    tctx.restore();
    badge(wall);
  }
  function badge(o) {
    tctx.save();
    tctx.translate(sx(o.x), sy(o.y));
    const size = Math.max(7, Math.min(13, u * 0.62));
    tctx.fillStyle = "#152230";
    tctx.beginPath();
    tctx.arc(0, 0, size, 0, 7);
    tctx.fill();
    tctx.fillStyle = tctx.strokeStyle = o.locked ? "#aee2ff" : "#ffe4be";
    if (o.locked) {
      tctx.lineWidth = 1.7;
      tctx.beginPath();
      tctx.arc(0, -size * 0.17, size * 0.32, Math.PI, 2 * Math.PI);
      tctx.stroke();
      tctx.fillRect(-size * 0.48, -size * 0.18, size * 0.96, size * 0.72);
    } else {
      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.font = "bold " + size * 1.45 + "px system-ui";
      tctx.fillText(o.hp, 0, 0);
    }
    tctx.restore();
  }
}
function grid() {
  const z = (V.x1 - V.x0) / (X1 - X0),
    g = z < 1.5 ? 1 : 2;
  ctx.lineWidth = 1;
  for (let x = Math.ceil(V.x0 / g) * g; x <= V.x1; x += g) {
    ctx.strokeStyle =
      (x / g) % 2 ? "rgba(238,240,234,.035)" : "rgba(238,240,234,.08)";
    ctx.beginPath();
    ctx.moveTo(sx(x) + 0.5, 0);
    ctx.lineTo(sx(x) + 0.5, H);
    ctx.stroke();
  }
  for (let y = Math.ceil(V.y0 / g) * g; y <= V.y1; y += g) {
    ctx.strokeStyle =
      (y / g) % 2 ? "rgba(238,240,234,.035)" : "rgba(238,240,234,.08)";
    ctx.beginPath();
    ctx.moveTo(0, sy(y) + 0.5);
    ctx.lineTo(W, sy(y) + 0.5);
    ctx.stroke();
  }
  if (z > 1.02) {
    const e = sx(X1 + 0.5);
    ctx.fillStyle = "rgba(0,0,0,.28)";
    ctx.fillRect(e, 0, W - e, H);
    ctx.strokeStyle = "rgba(255,216,77,.3)";
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(sx(X0), sy(Y1), sx(X1) - sx(X0), sy(Y0) - sy(Y1));
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = "rgba(238,240,234,.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, sy(0));
  ctx.lineTo(W, sy(0));
  const axis = wide ? 15 : 0;
  ctx.moveTo(sx(axis), 0);
  ctx.lineTo(sx(axis), H);
  ctx.stroke();
  const fs = Math.max(11, Math.min(16, (W / 32) * 0.55));
  ctx.font = fs + "px 'Gochi Hand',cursive";
  ctx.fillStyle = "rgba(238,240,234,.55)";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const step = (wide || W < 520 ? 5 : 4) * (z < 1.5 ? 1 : z < 2.4 ? 2 : 3);
  for (let x = step; x <= X1; x += step)
    ctx.fillText(graph.x(x), sx(x), sy(0) + 4);
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let y = Math.ceil((V.y0 + 0.5) / step) * step; y < V.y1 - 0.5; y += step)
    if (y) ctx.fillText(graph.y(y), sx(axis) - 5, sy(y));
}
function line(pts, n, col, w, a, dash) {
  if (n < 2) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(sx(pts[0][0]), sy(pts[0][1]));
  for (let i = 1; i < n; i++) ctx.lineTo(sx(pts[i][0]), sy(pts[i][1]));
  ctx.lineTo(sx(pts[n - 1][0]), sy(pts[n - 1][1]));
  ctx.stroke();
  ctx.restore();
}
function glitch(e, t) {
  const r = e.r * U(),
    w = RM ? 0 : Math.sin(t / 300 + e.ph);
  ctx.save();
  ctx.translate(sx(e.x), sy(e.y) + w * r * 0.08);
  if (e.boss) {
    if (e.hit > 0) {
      ctx.scale(1 - e.hit * 0.4, 1 - e.hit * 0.4);
      e.hit = Math.max(0, e.hit - 0.04);
    }
    ctx.fillStyle = YEL;
    ctx.strokeStyle = BOARD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.8);
    ctx.lineTo(-r * 0.6, -r * 1.35);
    ctx.lineTo(-r * 0.3, -r * 1.05);
    ctx.lineTo(0, -r * 1.45);
    ctx.lineTo(r * 0.3, -r * 1.05);
    ctx.lineTo(r * 0.6, -r * 1.35);
    ctx.lineTo(r * 0.55, -r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const pw = Math.min(14, r * 0.5),
      tw = e.max * pw + (e.max - 1) * 3;
    for (let i = 0; i < e.max; i++) {
      ctx.fillStyle = i < e.hp ? "#ff4d6d" : "rgba(238,240,234,.25)";
      ctx.fillRect(-tw / 2 + i * (pw + 3), r * 1.2, pw, pw * 0.6);
    }
  }
  if (e.shoot > 0) {
    ctx.scale(1 + e.shoot * 0.25, 1 + e.shoot * 0.25);
    e.shoot = Math.max(0, e.shoot - 0.04);
  }
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      rr =
        r * (i % 2 ? 0.78 : 1.06) +
        (RM ? 0 : Math.sin(t / 200 + e.ph + i) * r * 0.04);
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(255,126,176,.28)";
  ctx.fill();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  for (const s of [-1, 1]) {
    ctx.fillStyle = CHALK;
    ctx.beginPath();
    ctx.arc(s * r * 0.3, -r * 0.05, r * 0.17, 0, 7);
    ctx.fill();
    ctx.fillStyle = BOARD;
    ctx.beginPath();
    ctx.arc(s * r * 0.3 - r * 0.07, -r * 0.03, r * 0.08, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = CHALK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.4);
  ctx.lineTo(-r * 0.14, -r * 0.26);
  ctx.moveTo(r * 0.52, -r * 0.4);
  ctx.lineTo(r * 0.14, -r * 0.26);
  ctx.moveTo(-r * 0.2, r * 0.35);
  ctx.lineTo(r * 0.2, r * 0.35);
  ctx.stroke();
  ctx.restore();
}
function cannon() {
  const r = 0.9 * U();
  ctx.save();
  ctx.translate(sx(0), sy(0));
  ctx.save();
  ctx.rotate(-S.ang);
  ctx.fillStyle = YEL;
  ctx.strokeStyle = BOARD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, -r * 0.24, r * 1.35, r * 0.48, r * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, 7);
  ctx.fillStyle = "#4a4022";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = S.flash > 0 ? "#ff4d6d" : YEL;
  ctx.stroke();
  ctx.fillStyle = YEL;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 0.26, -r * 0.12, r * 0.12, 0, 7);
    ctx.fill();
  }
  ctx.strokeStyle = YEL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, r * 0.08, r * 0.3, 0.3, Math.PI - 0.3);
  ctx.stroke();
  if (S.flash > 0) {
    ctx.globalAlpha = S.flash;
    ctx.strokeStyle = "#ff4d6d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.2 + (1 - S.flash)), 0, 7);
    ctx.stroke();
    S.flash = Math.max(0, S.flash - 0.02);
  }
  ctx.restore();
}
function label(txt, x, y, col) {
  ctx.font = "16px 'Gochi Hand',cursive";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  const w = ctx.measureText(txt).width + 10;
  let px = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)),
    py = Math.max(22, y);
  ctx.fillStyle = "rgba(35,41,44,.85)";
  ctx.fillRect(px - w / 2, py - 20, w, 20);
  ctx.fillStyle = col;
  ctx.fillText(txt, px, py - 2);
}
function bubble(txt, x, y) {
  const fs = Math.max(15, Math.min(22, U() * 0.8));
  ctx.font = fs + "px 'Gochi Hand',cursive";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(txt).width + 18,
    h = fs + 12,
    bx = Math.max(4, Math.min(W - w - 4, x - 16)),
    by = Math.max(4, y - h);
  ctx.fillStyle = "rgba(35,41,44,.92)";
  ctx.strokeStyle = YEL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, h, 8);
  ctx.fill();
  ctx.stroke();
  const tx = Math.min(Math.max(x, bx + 10), bx + w - 10);
  ctx.beginPath();
  ctx.moveTo(tx - 6, by + h);
  ctx.lineTo(tx, by + h + 7);
  ctx.lineTo(tx + 6, by + h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tx - 6, by + h);
  ctx.lineTo(tx, by + h + 7);
  ctx.lineTo(tx + 6, by + h);
  ctx.stroke();
  ctx.fillStyle = YEL;
  ctx.fillText(txt, bx + 9, by + h / 2 + 1);
}
let lastFrame = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(3, (t - lastFrame) * 0.06);
  lastFrame = t;
  const A = S.anim;
  {
    let moved = false;
    for (const k of ["x0", "x1", "y0", "y1"]) {
      const d = VT[k] - V[k];
      if (Math.abs(d) > 0.01) {
        V[k] += RM ? d : d * 0.14;
        moved = true;
      } else V[k] = VT[k];
    }
    if (moved) drawTerrain();
  }
  if (A && A.wait > 0) A.wait -= dt;
  else if (A) {
    const before = A.i;
    A.v = Math.min(
      34,
      ((A.v || 2) + 0.15 / 0.065) * Math.pow(1.065, dt) - 0.15 / 0.065,
    );
    A.distance =
      (A.distance || 0) +
      dt * (RM ? 400 : A.v) * Math.max(1, A.pts.length / 1800);
    A.i = Math.min(A.pts.length, Math.max(1, Math.ceil(A.distance)));
    for (const k of A.ev.kills)
      if (k.i >= before && k.i < A.i) {
        const e = S.enemies[k.j];
        if (e.boss) {
          e.hp--;
          poof(e.x, e.y, "#c9a2ff", 40);
          if (e.hp <= 0) {
            e.alive = false;
            poof(e.x, e.y, YEL, 60);
            SFX.bossDown();
          } else {
            SFX.bossHit();
            e.si = (e.si + 1) % e.spots.length;
            [e.x, e.y] = e.spots[e.si];
            e.hit = 1;
            S.hint = 0;
            $("hintOut").textContent = "";
          }
        } else {
          e.alive = false;
          poof(e.x, e.y, PINK, 26);
          A.kc = (A.kc || 0) + 1;
          SFX.pop(A.kc - 1);
        }
      }
    if (A.i >= A.pts.length) {
      const ev = A.ev;
      if (ev.block) {
        impact(S, ev);
        updatePreview();
        drawTerrain();
        poof(ev.block.x, ev.block.y, "#b9c4cc", 14);
        SFX.rock();
      }
      if (ev.hitMe) {
        poof(0, 0, YEL, 26);
        SFX.hurt();
      }
      S.trails = [
        ...S.trails.filter((z) => z.col !== A.col),
        { pts: A.pts, col: A.col },
      ];
      S.anim = null;
      A.done(A);
    }
  }
  ctx.fillStyle = BOARD;
  ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(
    W / 2,
    H / 2,
    H * 0.2,
    W / 2,
    H / 2,
    W * 0.75,
  );
  vg.addColorStop(0, "rgba(255,255,255,.04)");
  vg.addColorStop(1, "rgba(0,0,0,.3)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  grid();
  ctx.drawImage(terr, 0, 0, W, H);
  for (const z of S.trails) line(z.pts, z.pts.length, z.col, 2, 0.22);
  if (S.pf && $("pv").checked && !S.busy)
    line(S.pf, S.pf.length, S.blockedPreview ? "#ff6969" : YEL, 2, 0.6, [6, 7]);
  for (const e of S.enemies)
    if (e.alive) {
      glitch(e, t);
      if (S.labels || e.boss)
        label(
          "(" + graph.x(e.x) + ", " + graph.y(e.y) + ")",
          sx(e.x),
          sy(e.y) - U() * (e.boss ? 2.6 : 1.05),
          PINK,
        );
    }
  cannon();
  {
    const v =
      (A && A.col === YEL && A.src) ||
      $("fx")
        .value.trim()
        .replace(/^y\s*=\s*/i, "");
    if (v)
      bubble(
        "y = " + (v.length > 34 ? v.slice(0, 33) + "…" : v),
        sx(0),
        sy(0) - U() * 1.25,
      );
  }
  if (A) {
    const sp = Math.min(1, (A.v || 0) / 34);
    line(A.pts, A.i, A.col, 8 + sp * 6, 0.18);
    line(A.pts, A.i, A.col, 3.2, 1);
    const p = A.pts[Math.max(0, A.i - 1)];
    if (sp > 0.3) {
      ctx.fillStyle = A.col;
      ctx.globalAlpha = 0.35 * sp;
      ctx.beginPath();
      ctx.arc(sx(p[0]), sy(p[1]), 6 + sp * 10, 0, 7);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(sx(p[0]), sy(p[1]), 4 + sp * 3, 0, 7);
    ctx.fill();
  }
  S.fx = S.fx.filter((p) => (p.life -= 0.025) > 0);
  for (const p of S.fx) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.004;
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.col;
    ctx.fillRect(sx(p.x) - 2, sy(p.y) - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  if (S.hov) {
    const { x, y } = S.hov;
    ctx.strokeStyle = "rgba(238,240,234,.25)";
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(sx(x), sy(y));
    ctx.lineTo(sx(x), sy(0));
    ctx.moveTo(sx(x), sy(y));
    ctx.lineTo(sx(0), sy(y));
    ctx.stroke();
    ctx.setLineDash([]);
    label(
      "(" +
        Math.round(graph.x(x) * 2) / 2 +
        ", " +
        Math.round(graph.y(y) * 2) / 2 +
        ")",
      sx(x),
      sy(y) - 10,
      CHALK,
    );
  }
}
function updatePreview() {
  S.pf = null;
  S.ang = 0;
  const v = $("fx").value.trim();
  if (!v) return;
  try {
    const f = graph.compile(v);
    if (!isFinite(f(0))) return;
    const path = trace(
      f,
      0,
      Math.min(X1 + 0.5, S.pvLen),
      0,
      YMAX + 1,
      graph.unit,
    );
    const predicted = resolve(S, path, true, YMAX);
    S.blockedPreview = !!predicted.block;
    S.pf = path.slice(0, predicted.stop + 1);
    const y0 = f(0),
      y1 = f(0.3);
    if (isFinite(y1) && Math.abs(y0) < 0.05)
      S.ang = Math.max(-1.4, Math.min(1.4, Math.atan2(y1 - y0, 0.3)));
    else S.ang = y0 > 0 ? 1.4 : y0 < 0 ? -1.4 : 0;
  } catch (e) {}
}

/* ---------- wiring ---------- */
$("fm").addEventListener("submit", (e) => {
  e.preventDefault();
  fire();
});
$("fx").addEventListener("input", () => {
  updatePreview();
  if ($("msg").classList.contains("err")) say("");
});
$("chips").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const inp = $("fx"),
    ins = b.dataset.i;
  if (ins === "CLR") {
    inp.value = "";
    updatePreview();
    inp.focus();
    return;
  }
  const s = inp.selectionStart ?? inp.value.length,
    en = inp.selectionEnd ?? s;
  inp.value = inp.value.slice(0, s) + ins + inp.value.slice(en);
  const c = s + (ins.endsWith("()") ? ins.length - 1 : ins.length);
  inp.focus();
  inp.setSelectionRange(c, c);
  updatePreview();
});
$("restart").addEventListener("click", () => {
  if (S.busy || !$("ov").hidden) return;
  $("ov").hidden = true;
  S.score = S.levelStart;
  build(S.level);
  lock(false);
});
const toWorld = (e) => {
  const r = cv.getBoundingClientRect();
  return {
    x: V.x0 + ((e.clientX - r.left) / r.width) * (V.x1 - V.x0),
    y: V.y1 - ((e.clientY - r.top) / r.height) * (V.y1 - V.y0),
  };
};
cv.addEventListener("pointermove", (e) => {
  S.hov = toWorld(e);
});
cv.addEventListener("pointerdown", (e) => {
  S.hov = toWorld(e);
});
cv.addEventListener("pointerleave", () => {
  S.hov = null;
});
const ro = new ResizeObserver(resize);
ro.observe(cv);
let saved = null;
try {
  saved = JSON.parse(localStorage.getItem("chalkCannons.v1"));
} catch (e) {}
resize();
if (saved && saved.level > 1) {
  S.score = saved.score || 0;
  build(saved.level);
  ov(
    "Welcome back!",
    "You reached level " +
      saved.level +
      " last time. Keep going, or start again from the beginning?",
    [
      ["Continue at level " + saved.level, () => lock(false)],
      [
        "Start over",
        () => {
          S.score = 0;
          build(1);
          save();
          lock(false);
        },
        1,
      ],
    ],
  );
} else build(1);
requestAnimationFrame(frame);
