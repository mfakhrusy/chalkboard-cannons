// Run the actual inline bundle without a browser dependency. Canvas calls are
// recorded only for the stroked paths we compare; real layout is not simulated.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Script } from "node:vm";
import { html } from "./build.mjs";
const game = new Script(html.match(/<script>([\s\S]+?)<\/script>/)[1]);

function launch({ classic = false, level = 1, reduced = true, width = 960 } = {}) {
  let frame,
    clock = 0,
    path = [],
    dashed = false,
    preview = [],
    trail = [];
  const timers = [];
  let label;
  function noop() {}
  const canvas = new Proxy(
    {
      roundRect(x, y, w, h, r) {
        if (r === 8) label = { x, y, w, h };
      },
      measureText: (t) => ({ width: t.length * 8 }),
      createRadialGradient: () => ({ addColorStop: noop }),
      beginPath() {
        path = [];
      },
      moveTo(x, y) {
        path.push(["M", x, y]);
      },
      lineTo(x, y) {
        path.push(["L", x, y]);
      },
      setLineDash(d) {
        dashed = d[0] === 6 && d[1] === 7;
      },
      stroke() {
        if (dashed && path.length > 1) preview = path;
        if (!dashed && this.lineWidth === 3.2) trail = path;
      },
      save() {
        this.saved = dashed;
      },
      restore() {
        dashed = this.saved;
      },
    },
    { get: (o, k) => o[k] ?? noop },
  );
  function element() {
    return {
      value: "",
      textContent: "",
      hidden: true,
      checked: true,
      getContext: () => canvas,
      getBoundingClientRect: () => ({ width, height: width * 0.75 }),
      addEventListener(k, fn) {
        this[k] = fn;
      },
      focus: noop,
      appendChild(child) {
        this.firstChild ??= child;
      },
      setAttribute: noop,
      setSelectionRange: noop,
    };
  }
  const el = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map((m) => [m[1], element()]));
  const store = new Map([
    ["chalkCannons.scale", classic ? "classic" : "wide"],
    ["chalkCannons.v1", JSON.stringify({ level, score: 0 })],
  ]);
  game.runInNewContext({
    document: { addEventListener: noop, getElementById: (id) => el[id], createElement: element },
    localStorage: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
    window: {},
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: reduced }),
    ResizeObserver: class {
      observe() {}
    },
    requestAnimationFrame: (fn) => {
      frame = fn;
    },
    setTimeout: (fn) => timers.push(fn),
  });
  if (level > 1) el.ovB.firstChild.onclick();
  function tick(n = 1) {
    while (n--) {
      clock += 17;
      frame(clock);
    }
  }
  function input(src) {
    preview = [];
    el.fx.value = src;
    el.fx.input();
    tick(3);
    return preview;
  }
  function shoot() {
    el.fm.submit({ preventDefault: noop });
  }
  function finish() {
    for (let i = 0; i < 400 && el.fire.disabled && el.ov.hidden; i++) {
      tick();
      if (timers.length) timers.shift()();
    }
    assert.ok(!el.fire.disabled || !el.ov.hidden, "shot did not finish");
  }
  return {
    el,
    input,
    shoot,
    finish,
    tick,
    label: () => label,
    trail: () => trail,
    preview: () => preview,
  };
}
for (const src of [
  "x",
  "x²",
  "sqrt(x)",
  "1/x",
  "log(x)",
  "tan(x/8)",
  "abs(x)",
  "x³",
  "sin²(x)",
  "√(25-x²)",
  "5floor(x/4)",
]) {
  test("bundle previews and fires " + src, () => {
    const ui = launch(),
      path = ui.input(src);
    assert.ok(path.length > 1);
    assert.ok(path.every(([, x, y]) => Number.isFinite(x) && Number.isFinite(y)));
    ui.shoot();
    assert.equal(ui.el.shots.textContent, 1);
    assert.ok(ui.el.fx.readOnly);
    ui.finish();
    assert.deepEqual(ui.trail(), path);
  });
}
test("invalid and empty graphs leave controls available and consume no shots", () => {
  const ui = launch();
  for (const expr of ["", "bad(", "sqrt(-1)", "x/0", "2000"]) {
    ui.input(expr);
    ui.shoot();
    assert.equal(ui.el.shots.textContent, 0);
    assert.ok(ui.el.msg.textContent);
    assert.ok(!ui.el.fire.disabled);
  }
  ui.input("0");
  ui.shoot();
  ui.finish();
  assert.equal(ui.el.ov.hidden, false);
});
test("scale switch recomputes an unchanged root expression", () => {
  const ui = launch();
  const wide = ui.input("sqrt(x)");
  ui.el.scale.value = "classic";
  ui.el.scale.change();
  ui.tick(3);
  assert.ok(ui.preview()[0][1] < wide[0][1]);
  ui.shoot();
  ui.finish();
});
test("limited previews at advanced levels still fire complete curves", () => {
  const ui = launch({ level: 52 });
  const path = ui.input("sqrt(x)");
  assert.ok(path.length > 1 && path.length < 3001);
  ui.shoot();
  ui.finish();
});
test("normal speed camera settles before a diagonal completes", () => {
  const ui = launch({ reduced: false });
  ui.input("x");
  ui.shoot();
  ui.finish();
  assert.match(ui.el.msg.textContent, /Missed/);
});

test("a hit beside a pole reports the contact point, not infinity", () => {
  const ui = launch();
  ui.input("1/(x+12)");
  ui.shoot();
  ui.finish();
  assert.match(ui.el.msg.textContent, /touched/);
  assert.doesNotMatch(ui.el.msg.textContent, /Infinity|NaN/);
});
test("a second submission while firing cannot spend another shot", () => {
  const ui = launch();
  ui.input("x");
  ui.shoot();
  ui.shoot();
  assert.equal(ui.el.shots.textContent, 1);
  ui.finish();
  assert.equal(ui.el.fx.readOnly, false);
});
test("the graph can win after a miss and advance with an empty input", () => {
  const ui = launch();
  ui.input("x²");
  ui.shoot();
  ui.finish();
  ui.input("0");
  ui.shoot();
  ui.finish();
  assert.equal(ui.el.ov.hidden, false);
  ui.el.ovB.firstChild.onclick();
  ui.tick();
  assert.equal(ui.el.lv.textContent, 2);
  assert.equal(ui.el.fx.value, "");
  assert.equal(ui.el.shots.textContent, 0);
  assert.equal(ui.el.fire.disabled, false);
});
test("a pole has separate canvas strokes, not a vertical connecting shot", () => {
  const ui = launch();
  const pts = ui.input("1/x");
  assert.equal(pts.filter((p) => p[0] === "M").length, 2);
  ui.shoot();
  ui.finish();
  assert.equal(ui.trail().filter((p) => p[0] === "M").length, 2);
});
for (const width of [360, 960])
  test("x^2 leaves the cannon visible at width " + width, () => {
    const ui = launch({ width });
    const path = ui.input("x^2");
    const [, x, y] = path[0],
      label = ui.label();
    assert.ok(label.x >= 0 && label.x + label.w <= width);
    assert.ok(x > label.x + label.w + 4 || x < label.x - 4 || y > label.y + label.h + 4);
    ui.shoot();
    ui.finish();
    assert.match(ui.el.msg.textContent, /144/);
    ui.input("(x+12)^2");
    ui.shoot();
    ui.finish();
    assert.match(ui.el.ovT.textContent, /Level 1 cleared/);
  });
