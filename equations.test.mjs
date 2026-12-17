import test from "node:test";
import assert from "node:assert/strict";
import { compile, graphScale } from "./src/math.mjs";
import { curvePoints, playerShot } from "./src/physics.mjs";
import { examplesFor } from "./src/examples.mjs";

function close(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
    actual + " != " + expected,
  );
}
const cases = [
  ["x", 0, 0],
  ["Y = X", -4, -4],
  ["f(x) = -x²", 3, -9],
  ["x³", -2, -8],
  ["x⁻²", 2, 0.25],
  ["x¹⁰", 2, 1024],
  ["2^3^2", 0, 512],
  ["-2^2", 0, -4],
  ["(-2)^2", 0, 4],
  ["2^-3", 0, 0.125],
  ["x**2+2*x+1", -4, 9],
  ["2--3", 0, 5],
  ["x/-2", -6, 3],
  ["1/2x", 6, 3],
  [".5x", 4, 2],
  ["2.×x÷4", 6, 3],
  ["1.25e-2x", 4, 0.05],
  ["2E3", 0, 2000],
  ["x90", 2, 180],
  ["(x+1)(x-2)", 3, 4],
  ["3(x-1)²", 4, 27],
  ["2·x−3", -1, -5],
  ["2pi", 0, 2 * Math.PI],
  ["πx", 2, 2 * Math.PI],
  ["e^x", 1, Math.E],
  ["exp(x)", 1, Math.E],
  ["|x-5|", 2, 3],
  ["2|x|+|x+1|", -2, 5],
  ["abs(-x)", -3, 3],
  ["sqrt(x)", 9, 3],
  ["√(x²)", -3, 3],
  ["∛x", -8, -2],
  ["cbrt(x)", -27, -3],
  ["log(100)", 0, 2],
  ["log10(1000)", 0, 3],
  ["log2(8)", 0, 3],
  ["ln(e)", 0, 1],
  ["sin(π/2)", 0, 1],
  ["sin -x", Math.PI / 2, -1],
  ["cos x", Math.PI, -1],
  ["2sin(x)cos(x)", Math.PI / 4, 1],
  ["sin²(x)+cos²(x)", -5, 1],
  ["sin(x)^2", 0.7, Math.sin(0.7) ** 2],
  ["tan(pi/4)", 0, 1],
  ["cot(pi/4)", 0, 1],
  ["sec(0)", 0, 1],
  ["csc(pi/2)", 0, 1],
  ["asin(1)", 0, Math.PI / 2],
  ["acos(0)", 0, Math.PI / 2],
  ["atan(1)", 0, Math.PI / 4],
  ["arcsin(0)+arccos(1)+arctan(0)", 0, 0],
  ["atan2(1,-1)", 0, (3 * Math.PI) / 4],
  ["tanh(x)", 3, Math.tanh(3)],
  ["cosh(0)", 0, 1],
  ["sinh(0)", 0, 0],
  ["atanh(tanh(x))", 0.4, 0.4],
  ["asinh(sinh(x))", -2, -2],
  ["acosh(cosh(x))", 2, 2],
  ["sech(x+40)30", -40, 30],
  ["2floor(x/5)", -1, -2],
  ["ceil(-1.2)", 0, -1],
  ["round(-1.5)", 0, -1],
  ["sign(-2)", 0, -1],
  ["min(x,3)", -2, -2],
  ["max(min(x,3),-3)", -6, -3],
  ["pow(x,3)", -2, -8],
  ["0!", 0, 1],
  ["5!", 0, 120],
  ["(-0.5)!", 0, Math.sqrt(Math.PI)],
  ["(x/4)!", 2, Math.sqrt(Math.PI) / 2],
  ["3!^2", 0, 36],
  ["2^3!", 0, 64],
  ["-3!", 0, -6],
  ["floor(x/4)!", 17, 24],
];
for (const [src, x, y] of cases)
  test("evaluate " + src, () => {
    close(compile(src)(x), y);
    for (const wide of [false, true]) {
      const g = graphScale(wide);
      close(g.y(g.compile(src)((x - g.x(0)) / g.unit)), y);
    }
  });
for (const src of [
  "",
  " ",
  "y=",
  "x+",
  "*x",
  "x^^2",
  "x//2",
  "()",
  "(",
  "x)",
  "((x)",
  "sin(",
  "cos()",
  "abc",
  "NaN",
  "Infinity",
  "1..2",
  "2.3.4",
  "2 3",
  "1e999",
  "x=3",
  "y==x",
  "x;alert(1)",
  "x.constructor",
  "[x]",
  "|x",
  "atan2(1)",
  "pow(,2)",
  "max(1,2,3)",
  "x,2",
  "!x",
  "x".repeat(513),
])
  test("reject " + src.slice(0, 24), () => assert.throws(() => compile(src)));
for (const src of [
  "sqrt(-1)",
  "ln(0)",
  "log(-1)",
  "asin(2)",
  "acos(-2)",
  "tan(pi/2)",
  "sec(pi/2)",
  "cot(0)",
  "csc(pi)",
  "1/0",
  "0/0",
  "(-1)!",
  "171!",
  "exp(1000)",
  "(-1)^0.5",
]) {
  test("outside domain " + src, () => {
    assert.ok(!Number.isFinite(compile(src)(0)));
    assert.throws(() => curvePoints(compile(src), 1, 35), RangeError);
  });
}
function board(x, y, r = 0.1) {
  return { rocks: [], walls: [], craters: [], enemies: [{ x, y, r, alive: true }] };
}
for (const wide of [false, true]) {
  const g = graphScale(wide);
  for (const [src] of examplesFor(wide)) {
    test((wide ? "Wide" : "Classic") + " Shape Book " + src, () => {
      const fn = g.compile(src);
      const pts = curvePoints(fn, g.unit, 35);
      assert.ok(pts.length > 1);
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        assert.ok(Number.isFinite(y) && Math.abs(y) <= 35 && x >= 0 && x <= 30);
        if (i) assert.ok(x > pts[i - 1][0]);
        close(y, fn(x));
      }
    });
  }
}
const wide = graphScale(true);
for (const [src, x, y] of [
  ["x^2", -10, 100],
  ["-x²", 2, -4],
  ["x³", 4, 64],
  ["sqrt(x)", 25, 5],
  ["log(x)", 10, 1],
  ["ln(x)", 1, 0],
  ["exp(x)", 0, 1],
  ["1/x", 2, 0.5],
  ["asin(x)", 1, Math.PI / 2],
  ["acos(x)", -1, Math.PI],
  ["√(16-x²)", 0, 4],
  ["sqrt(x-60)", 60, 0],
  ["√(-x-60)", -60, 0],
  ["1/(x-4)", 5, 1],
  ["3tan(x)", Math.PI, 0],
  ["sqrt(x²-4)", 3, Math.sqrt(5)],
  ["abs(x)", -12, 12],
  ["x!", 4, 24],
  ["(x-20)^2", 20, 0],
  ["x^2-3600", 60, 0],
  ["2^x", 5, 32],
]) {
  test("Wide hits " + src + " at " + x, () => {
    const s = board((x + 60) / 4, y / 4);
    const before = structuredClone(s);
    const { pts, ev } = playerShot(s, wide.compile(src), 4, 35);
    assert.equal(ev.kills.length, 1);
    assert.deepEqual(s, before);
    assert.ok(pts.every(([u, v]) => u >= 0 && u <= 30 && Math.abs(v) <= 35));
  });
}
for (const src of [
  "1/x",
  "1/(x-.007)",
  "10sign(x-.007)",
  "20floor(x)+10",
  "sqrt(x²-16)",
  "tan(x+pi/2)",
]) {
  test("no phantom collision across " + src, () => {
    const s = board(15, 0, 0.03);
    s.rocks.push({ x: 15, y: 0, r: 0.05 });
    const { ev, pts } = playerShot(s, wide.compile(src), 4, 35);
    assert.ok(pts.some((p) => p[2]));
    assert.equal(ev.kills.length, 0);
    assert.equal(ev.block, undefined);
  });
}
test("obstacle on later branch cancels a previous hit", () => {
  const s = board(14, -0.0625);
  s.rocks.push({ x: 16, y: 0.0625, r: 0.2, locked: true });
  const { ev } = playerShot(s, wide.compile("1/x"), 4, 35);
  assert.ok(ev.block);
  assert.equal(ev.kills.length, 0);
});
test("a single real point can hit but cannot sweep a vertical line", () => {
  const { pts, ev } = playerShot(board(15, 0), wide.compile("sqrt(-x²)"), 4, 35);
  assert.equal(pts.length, 1);
  assert.equal(ev.kills.length, 1);
});
test("sign has a true isolated point at zero", () => {
  const { ev } = playerShot(board(15, 0), wide.compile("10sign(x)"), 4, 35);
  assert.equal(ev.kills.length, 1);
});
test("fractional factorial stays finite until real overflow", () => {
  const f = compile("x!");
  assert.ok(Number.isFinite(f(169.5)));
  close(f(169.5) / f(168.5), 169.5);
});
test("odd roots preserve the real branch on negative inputs", () => {
  close(compile("x^(1/3)")(-8), -2);
  close(compile("pow(x,2/3)")(-8), 4);
  close(compile("x^(-1/3)")(-8), -0.5);
  assert.ok(Number.isNaN(compile("x^(1/4)")(-16)));
});
test("unparenthesized function coefficients", () => {
  close(compile("sin 2x")(Math.PI / 4), 1);
  close(compile("cos -2x")(Math.PI / 2), -1);
  close(compile("sin(2)x")(3), Math.sin(2) * 3);
});
test("sampled polynomials and trigonometric functions agree with independent formulas", () => {
  for (let a = -5; a <= 5; a++)
    for (let b = -3; b <= 3; b++) {
      const expression = a + "x²+(" + b + ")x+3sin(x/5)";
      for (const wideMode of [true, false]) {
        const g = graphScale(wideMode),
          f = g.compile(expression);
        for (let i = 0; i <= 90; i++) {
          const u = i / 3,
            x = g.x(u);
          close(g.y(f(u)), a * x * x + b * x + 3 * Math.sin(x / 5));
        }
      }
    }
});
test("flat lines at both limits and completely off-screen curves", () => {
  for (const s of [-1, 1]) {
    assert.equal(curvePoints(() => 35 * s, 4, 35).at(-1)[0], 30);
    assert.throws(() => curvePoints(() => 35.1 * s, 4, 35), RangeError);
  }
});
test("steep continuous line still hits between base samples", () => {
  const { ev } = playerShot(board(15.0025, 0), wide.compile("10000(x-.01)"), 4, 35);
  assert.equal(ev.kills.length, 1);
});
test("boss stops the shot before obstacles beyond it", () => {
  const s = board(10, 0);
  s.enemies[0].boss = true;
  s.rocks.push({ x: 20, y: 0, r: 1 });
  const { ev, pts } = playerShot(s, () => 0, 4, 35);
  assert.equal(ev.kills.length, 1);
  assert.ok(pts[ev.stop][0] <= 10);
  assert.equal(ev.block, undefined);
});

for (const src of ["sqrt(0.00001-(x-.01)^2)", "10000000(x-.01)^2"]) {
  test("narrow visible region between grid samples " + src, () => {
    const { ev } = playerShot(board(15.0025, 0), wide.compile(src), 4, 35);
    assert.equal(ev.kills.length, 1);
  });
}
for (const src of ["sin(50pi*x)", "sin(100pi*x)"]) {
  test("a periodic function synchronized with the grid is not a flat line: " + src, () => {
    const pts = curvePoints(wide.compile(src), 4, 35);
    assert.ok(pts.some((p) => p[1] > 0.2));
    assert.ok(pts.some((p) => p[1] < -0.2));
  });
}
test("undefined intermediate values do not become valid points", () => {
  for (const src of ["1/(1/x)", "atan(log(x))", "min(3,ln(x))", "sign(1/x)", "(1/x)^0"]) {
    assert.ok(!Number.isFinite(compile(src)(0)), src);
  }
});
test("variable exponents do not generate spurious negative-base curves", () => {
  assert.ok(Number.isNaN(compile("x^x")(-0.2)));
  assert.equal(compile("x^x")(-2), 0.25);
});
