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
