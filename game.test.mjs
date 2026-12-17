import test from "node:test";
import assert from "node:assert/strict";
import { compile } from "./src/math.mjs";
import { resolve, trace } from "./src/physics.mjs";
import { levelData } from "./src/levels.mjs";
import { stars } from "./src/ratings.mjs";
const board = () => ({
  rocks: [],
  craters: [],
  enemies: [{ x: 27, y: 0, r: 0.85, alive: true }],
});
test("dense waves cross the board and hit a distant target", () => {
  const path = trace(compile("sin(90x)"), 0, 30.5, 0);
  assert.equal(path.at(-1)[0], 30.5);
  assert.ok(path.length <= 12202);
  assert.equal(resolve(board(), path, true).kills.length, 1);
});
test("vertical segments cannot skip rocks", () => {
  const s = board();
  s.rocks.push({ x: 0, y: 4, r: 1 });
  assert.ok(resolve(s, trace(compile("8"), 0, 30, 0), true).crater);
});
test("enemy shots trace backwards", () =>
  assert.equal(
    resolve(
      board(),
      trace(() => 0, 12, -2.5, 0),
      false,
    ).hitMe,
    true,
  ));
test("sech, implicit multiplication and errors", () => {
  assert.equal(compile("6sech((x-10)/2)")(10), 6);
  assert.throws(() => compile("sin("));
});
test("seeded stages and bosses", () => {
  for (let l = 1; l <= 150; l++) {
    const { d } = levelData(l);
    assert.deepEqual(d, levelData(l).d);
    assert.equal(!!d.boss, l % 5 === 0);
    assert.ok(d.boss ? d.boss.spots.length : d.e.length);
  }
});
test("stars reward efficiency and full hearts", () => {
  assert.deepEqual([stars(1, 1, 3), stars(1, 1, 2), stars(4, 1, 3)], [3, 2, 1]);
});
import { graphScale } from "./src/math.mjs";
test("Wide scale shows the entire shifted sech peak and hits at its apex", () => {
  const g = graphScale(true),
    f = g.compile("sech(x+40)30");
  assert.deepEqual([g.x(0), g.x(30), g.y(12)], [-60, 60, 48]);
  const pts = trace(f, 0, 30.5, 0, 13, g.unit);
  assert.equal(pts.at(-1)[0], 30.5);
  const [x, y] = pts.reduce((a, b) => (a[1] > b[1] ? a : b));
  assert.deepEqual([g.x(x), g.y(y)], [-40, 30]);
  const s = board();
  s.enemies[0] = { x: 5, y: 7.5, r: 0.85, alive: true };
  assert.equal(resolve(s, pts, true).kills.length, 1);
  assert.equal(graphScale(false).compile("2x")(4), 8);
});
import { terrain } from "./src/levels.mjs";
import { impact, playerShot, solid } from "./src/physics.mjs";
function stage(level) {
  const { d } = levelData(level);
  return {
    ...terrain(level, d),
    craters: [],
    enemies: d.e.map(([x, y]) => ({ x, y, r: 0.85, alive: true })),
  };
}
test("the wide sweep hits a locked stone on repeated attempts", () => {
  const s = stage(2),
    g = graphScale(true);
  for (let i = 0; i < 3; i++) {
    const { ev } = playerShot(s, g.compile("sin(x90)50"), 4, 35);
    assert.ok(ev.block.obstacle.locked);
    assert.equal(ev.kills.length, 0);
    impact(s, ev);
    assert.equal(s.craters.length, 0);
  }
  assert.equal(playerShot(s, g.compile("0"), 4, 35).ev.kills.length, 2);
});
test("a stone after a target cancels all credit, but chips at impact", () => {
  const s = board();
  s.enemies[0].x = 5;
  s.rocks = [{ x: 10, y: 0, r: 2 }];
  const { ev } = playerShot(s, () => 0, 1, 35);
  assert.deepEqual(ev.kills, []);
  assert.equal(s.craters.length, 0);
  impact(s, ev);
  assert.equal(s.craters.length, 1);
  assert.equal(solid(s, ev.block.x, 0), false);
});
test("numbered walls break, locked walls persist, and restart restores terrain", () => {
  for (const level of [7, 11, 15]) {
    const s = stage(level),
      w = s.walls[0],
      fn = () => w.y;
    const hits = level === 7 ? 1 : level === 11 ? 2 : Infinity;
    assert.equal(w.hp, hits);
    for (let i = 0; i < Math.min(hits, 4); i++) {
      const { ev } = playerShot(s, fn, 1, 35);
      assert.equal(ev.block.obstacle, w);
      assert.equal(w.hp, hits - i);
      impact(s, ev);
    }
    assert.equal(solid(s, w.x, w.y), w.locked);
    assert.equal(stage(level).walls[0].hp, hits);
  }
});
test("lesson shots can still reach their targets", () => {
  for (const [l, expr] of [
    [1, "0"],
    [2, "0"],
    [3, "0.5x"],
    [4, "x"],
    [6, "2x"],
    [7, "-0.5x"],
    [8, "-x"],
    [9, "3"],
    [11, "x/3"],
    [12, "-0.1x(x-14)"],
    [13, "-0.05x(x-20)"],
    [14, "-0.25x-0.08x(x-16)"],
    [16, "4sin(x/3)"],
    [17, "3cos(x/2)-3"],
    [18, "abs(x-10)-10"],
    [19, "3floor(x/8)"],
  ]) {
    const { ev } = playerShot(stage(l), compile(expr), 1, 35);
    assert.ok(ev.kills.length > 0, "level " + l);
    const wide = graphScale(true);
    const equivalent = "4*(" + expr.replaceAll("x", "((x+60)/4)") + ")";
    const result = playerShot(stage(l), wide.compile(equivalent), wide.unit, 35);
    assert.deepEqual(
      result.ev.kills.map((k) => k.j),
      ev.kills.map((k) => k.j),
      "Wide lesson " + l,
    );
  }
});
test("walls leave a gap and clear every target and boss position", () => {
  for (let l = 1; l <= 300; l++) {
    const { d } = levelData(l),
      { walls } = terrain(l, d);
    for (const w of walls) {
      assert.ok(w.h < 24);
      for (const [x, y] of [...d.e, ...(d.boss?.spots || [])]) {
        assert.ok(
          Math.hypot(
            Math.max(0, Math.abs(x - w.x) - w.w / 2),
            Math.max(0, Math.abs(y - w.y) - w.h / 2),
          ) > 1,
        );
      }
    }
  }
});

test("Wide y=x starts on the diagonal and reaches the origin", () => {
  const g = graphScale(true),
    s = board();
  s.enemies[0].x = 15;
  const { pts, ev } = playerShot(s, g.compile("x"), g.unit, 35);
  assert.deepEqual(pts[0], [0, -15]);
  assert.ok(pts.every(([x, y]) => Math.abs(g.x(x) - g.y(y)) < 1e-8));
  assert.equal(ev.kills.length, 1);
  assert.ok(pts[ev.stop][0] >= 30);
});
test("a raised line never sweeps through obstacles below its launch point", () => {
  const s = board();
  s.rocks.push({ x: 0, y: 4, r: 1 });
  const { pts, ev } = playerShot(s, () => 8, 1, 35);
  assert.ok(pts.every(([, y]) => y === 8));
  assert.equal(ev.block, undefined);
  assert.throws(() => playerShot(s, () => Infinity, 1, 35), RangeError);
});
