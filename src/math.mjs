/* ---------- function reader ---------- */
const FN = {
  tanh: Math.tanh,
  sinh: Math.sinh,
  cosh: Math.cosh,
  sech: (x) => 1 / Math.cosh(x),
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  abs: Math.abs,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  log: Math.log10,
  ln: Math.log,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sign: Math.sign,
};
const NAMES = [
  "sqrt",
  "cbrt",
  "floor",
  "ceil",
  "round",
  "sign",
  "asin",
  "acos",
  "atan",
  "tanh",
  "sinh",
  "cosh",
  "sech",
  "sin",
  "cos",
  "tan",
  "abs",
  "log",
  "exp",
  "ln",
  "pi",
  "x",
  "e",
];
const GC = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];
function gamma(z) {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let a = GC[0];
  for (let i = 1; i < 9; i++) a += GC[i] / (z + i);
  const t = z + 7.5;
  return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * a;
}
function fact(n) {
  if (Number.isInteger(n)) {
    if (n < 0) return NaN;
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  return gamma(n + 1);
}
function tokenize(s) {
  s = s
    .toLowerCase()
    .replace(/^\s*y\s*=/, "")
    .replace(/π/g, "pi")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "^2")
    .replace(/−/g, "-");
  const t = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (m) {
      t.push({ k: "n", v: parseFloat(m[1]) });
      i += m[1].length;
      continue;
    }
    if ("+-*/^()!".includes(c)) {
      t.push({ k: c });
      i++;
      continue;
    }
    const nm = NAMES.find((n) => s.startsWith(n, i));
    if (nm) {
      t.push({ k: FN[nm] ? "f" : "id", v: nm });
      i += nm.length;
      continue;
    }
    throw Error(
      "I don’t understand “" + c + "”. Use x, numbers, + − * / ^ and brackets.",
    );
  }
  return t;
}
export function compile(src) {
  const t = tokenize(src);
  let p = 0;
  if (!t.length) throw Error("Type a function first, like 0.5x");
  const pk = () => t[p] && t[p].k;
  const eat = (k) => {
    if (pk() !== k) throw Error("A closing bracket ) is missing.");
    p++;
  };
  function expr() {
    let a = term();
    while (pk() === "+" || pk() === "-") {
      const o = t[p++].k,
        b = term(),
        l = a;
      a = o === "+" ? (x) => l(x) + b(x) : (x) => l(x) - b(x);
    }
    return a;
  }
  function term() {
    let a = unary();
    for (;;) {
      const k = pk();
      if (k === "*" || k === "/") {
        p++;
        const b = unary(),
          l = a;
        a = k === "*" ? (x) => l(x) * b(x) : (x) => l(x) / b(x);
      } else if (k === "n" || k === "id" || k === "f" || k === "(") {
        const b = power(),
          l = a;
        a = (x) => l(x) * b(x);
      } else return a;
    }
  }
  function unary() {
    if (pk() === "-") {
      p++;
      const a = unary();
      return (x) => -a(x);
    }
    if (pk() === "+") {
      p++;
      return unary();
    }
    return power();
  }
  function power() {
    let a = atom();
    while (pk() === "!") {
      p++;
      const b = a;
      a = (x) => fact(b(x));
    }
    if (pk() === "^") {
      p++;
      const b = unary();
      return (x) => Math.pow(a(x), b(x));
    }
    return a;
  }
  function atom() {
    const tk = t[p];
    if (!tk) throw Error("Something is missing at the end.");
    if (tk.k === "n") {
      p++;
      const v = tk.v;
      return () => v;
    }
    if (tk.k === "id") {
      p++;
      if (tk.v === "x") return (x) => x;
      const v = tk.v === "pi" ? Math.PI : Math.E;
      return () => v;
    }
    if (tk.k === "f") {
      p++;
      const f = FN[tk.v];
      let a;
      if (pk() === "(") {
        p++;
        a = expr();
        eat(")");
      } else a = power();
      return (x) => f(a(x));
    }
    if (tk.k === "(") {
      p++;
      const a = expr();
      eat(")");
      return a;
    }
    throw Error("“" + tk.k + "” is in a strange place.");
  }
  const f = expr();
  if (p < t.length)
    throw Error(
      pk() === ")"
        ? "There is an extra closing bracket )."
        : "I can’t read part of that.",
    );
  return f;
}

// Keep level geometry and collision tolerances in board units.
export function graphScale(wide) {
  const unit = wide ? 4 : 1,
    origin = wide ? -60 : 0;
  const x = (u) => origin + unit * u,
    y = (v) => unit * v;
  return {
    x,
    y,
    unit,
    compile(src) {
      const fn = compile(src);
      return (u) => fn(x(u)) / unit;
    },
  };
}
