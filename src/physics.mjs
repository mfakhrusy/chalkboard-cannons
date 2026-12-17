export const X0 = -2;
export const X1 = 30;
export const Y0 = -12;
export const Y1 = 12;

// Sample in x, independent of arc length. Refine steep intervals up to 8 times.
export function trace(f, xa, xb, y0, lim = Y1 + 1, unit = 1) {
  const step = 0.02 / unit;
  const pts = [[xa, y0]],
    steps = Math.ceil(Math.abs(xb - xa) / step);
  for (let k = 0; k <= steps; k++) {
    const x = k === steps ? xb : xa + Math.sign(xb - xa) * k * step,
      y = f(x);
    if (!Number.isFinite(y)) break;
    const [px, py] = pts.at(-1);
    const count = k ? Math.min(8, Math.max(1, Math.ceil(Math.abs(y - py) / 0.25))) : 1;
    for (let i = 1; i <= count; i++) {
      const u = i === count ? x : px + ((x - px) * i) / count,
        v = i === count ? y : f(u);
      if (!Number.isFinite(v)) return pts;
      pts.push([u, Math.max(-lim, Math.min(lim, v))]);
      if (Math.abs(v) > lim) return pts;
    }
  }
  return pts;
}
// Check intermediate positions without adding animation frames.
export function resolve(S, pts, mine, lim = Y1 + 0.3) {
  const ev = { kills: [], stop: pts.length - 1, crater: null, hitMe: false },
    seen = new Set();
  for (let i = 0; i < pts.length; i++) {
    // Test branch starts as points. Never sweep a projectile across a gap.
    const [a, b] = i === 0 || pts[i][2] ? pts[i] : pts[i - 1],
      [c, d] = pts[i];
    const steps = Math.max(1, Math.ceil(Math.abs(d - b) / 0.06));
    for (let jStep = 1; jStep <= steps; jStep++) {
      const x = a + ((c - a) * jStep) / steps,
        y = b + ((d - b) * jStep) / steps;
      if (x < X0 - 0.5 || x > X1 + 0.5 || y < -lim || y > lim) {
        pts[i][0] = x;
        pts[i][1] = y;
        ev.stop = i;
        return ev;
      }
      const obstacle = obstacleAt(S, x, y);
      if (obstacle) {
        pts[i][0] = x;
        pts[i][1] = y;
        ev.stop = i;
        // Nothing is awarded until the complete path has passed validation.
        ev.kills.length = 0;
        ev.block = { x, y, obstacle };
        if (!obstacle.locked && !obstacle.w) ev.crater = { x, y, r: 1.3 };
        return ev;
      }
      if (mine) {
        let bossHit = false;
        S.enemies.forEach((e, j) => {
          if (e.alive && !seen.has(j) && Math.hypot(x - e.x, y - e.y) < e.r + 0.05) {
            seen.add(j);
            ev.kills.push({ i, j, x: e.x, y: e.y, hitX: x, hitY: y, boss: e.boss });
            if (e.boss) bossHit = true;
          }
        });
        if (bossHit) {
          pts[i][0] = x;
          pts[i][1] = y;
          ev.stop = i;
          return ev;
        }
      } else if (Math.hypot(x, y) < 0.9) {
        ev.hitMe = true;
        pts[i][0] = x;
        pts[i][1] = y;
        ev.stop = i;
        return ev;
      }
    }
  }
  return ev;
}

function obstacleAt(S, x, y) {
  for (const w of S.walls || [])
    if (w.hp > 0 && Math.abs(x - w.x) <= w.w / 2 && Math.abs(y - w.y) <= w.h / 2) return w;
  for (const r of S.rocks)
    if ((x - r.x) ** 2 + (y - r.y) ** 2 <= r.r * r.r) {
      if (r.locked || !S.craters.some((c) => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r)) return r;
    }
}
export function solid(S, x, y) {
  return !!obstacleAt(S, x, y);
}
// Only apply damage at impact. Previewing and evaluating a second path are pure.
export function impact(S, ev) {
  if (!ev.block) return;
  const o = ev.block.obstacle;
  if (o.locked) return;
  if (o.w) o.hp = Math.max(0, o.hp - 1);
  else S.craters.push(ev.crater);
}
// Player equations may enter the board late, leave it and return.
// A third coordinate of true starts a new stroke for both drawing and collision.
export function curvePoints(f, unit, maxY, end = X1) {
  const pts = [];
  const visible = (y) => Number.isFinite(y) && Math.abs(y) <= maxY;
  let gap = true,
    budget = 200000;
  function sample(x) {
    if (--budget < 0) throw new RangeError("Too many sharp turns. Try a lower frequency.");
    return f(x);
  }
  function add(x, y) {
    if (!visible(y)) {
      gap = true;
      return;
    }
    pts.push(gap && pts.length ? [x, y, true] : [x, y]);
    gap = false;
  }
  function interval(a, b, ya, yb, depth) {
    const left = visible(ya),
      right = visible(yb);

    const steep = left && right && Math.abs(ya - yb) > 0.1;
    // Check the interior even for matching endpoints: narrow islands, holes
    // and waves can fall entirely between two ordinary grid samples.
    if (depth === 0 || left !== right || steep || (!left && !right && ya * yb < 0)) {
      let mid = (a + b) / 2,
        ym = sample(mid);
      if (depth === 0 && left && right && visible(ym) && Math.abs(ym - (ya + yb) / 2) < 0.04) {
        // An off-center probe avoids synchronizing with periodic functions.
        const ratio = 0.38196601125;
        const u = a + (b - a) * ratio,
          v = sample(u);
        if (!visible(v) || Math.abs(v - (ya + (yb - ya) * ratio)) >= 0.04) {
          mid = u;
          ym = v;
        }
      }
      const straight =
        left &&
        right &&
        visible(ym) &&
        Math.abs(ym - (ya + ((yb - ya) * (mid - a)) / (b - a))) < 0.04;
      const outside =
        !left && !right && !visible(ym) && !(ya * yb < 0 || ya * ym < 0 || ym * yb < 0);
      if (!straight && !outside) {
        if (depth < 14) {
          interval(a, mid, ya, ym, depth + 1);
          interval(mid, b, ym, yb, depth + 1);
          return;
        }
        // A jump that persists down to the sampling limit is a gap.
        gap = true;
      }
    }
    add(b, yb);
  }
  const density = 50 * unit;
  let a = 0,
    ya = sample(0);
  add(0, ya);
  for (let i = 1; a < end; i++) {
    const b = Math.min(end, i / density),
      yb = sample(b);
    interval(a, b, ya, yb, 0);
    a = b;
    ya = yb;
  }
  if (!pts.length)
    throw new RangeError("No points on the board. Try shifting or scaling your equation.");
  return pts;
}
export function playerShot(S, f, unit, maxY) {
  const pts = curvePoints(f, unit, maxY);
  const ev = resolve(S, pts, true, maxY);
  return { pts, ev };
}
