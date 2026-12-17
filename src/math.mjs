/* ---------- function reader ---------- */
const FN = {
  tanh: Math.tanh,
  sinh: Math.sinh,
  cosh: Math.cosh,
  sech: (x) => 1 / Math.cosh(x),
  sin: Math.sin,
  cos: Math.cos,
  tan: (x) => (Math.abs(Math.cos(x)) < 1e-14 ? NaN : Math.tan(x)),
  sec: (x) => (Math.abs(Math.cos(x)) < 1e-14 ? NaN : 1 / Math.cos(x)),
  csc: (x) => (Math.abs(Math.sin(x)) < 1e-14 ? NaN : 1 / Math.sin(x)),
  cot: (x) => (Math.abs(Math.sin(x)) < 1e-14 ? NaN : Math.cos(x) / Math.sin(x)),
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  log10: Math.log10,
  log2: Math.log2,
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
const BINARY = { min: Math.min, max: Math.max, pow: realPower, atan2: Math.atan2 };
const NAMES = [...Object.keys(FN), ...Object.keys(BINARY), "pi", "x", "e"].sort(
  (a, b) => b.length - a.length,
);
const GC = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];
function gamma(z) {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let a = GC[0];
  for (let i = 1; i < 9; i++) a += GC[i] / (z + i);
  const t = z + 7.5;
  // Work in log space so finite fractional factorials near 170 do not overflow.
  return Math.exp(0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a));
}
function fact(n) {
  if (!Number.isFinite(n)) return NaN;
  if (Number.isInteger(n)) {
    if (n < 0) return NaN;
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  return gamma(n + 1);
}
function realPower(base, exponent, constant = true) {
  if (!Number.isFinite(base) || !Number.isFinite(exponent)) return NaN;
  if (constant && base < 0 && !Number.isInteger(exponent)) {
    // Real roots with small odd denominators, including x^(1/3).
    for (let q = 3; q <= 31; q += 2) {
      const n = Math.round(exponent * q);
      if (Number.isSafeInteger(n) && n / q === exponent)
        return (n % 2 === 0 ? 1 : -1) * Math.pow(-base, exponent);
    }
  }
  return Math.pow(base, exponent);
}
function tokenize(s) {
  if (s.length > 512) throw Error("Please use at most 512 characters.");
  s = s
    .toLowerCase()
    .replace(/^\s*(?:y|f\s*\(\s*x\s*\))\s*=/, "")
    .replace(/π/g, "pi")
    .replace(/[×·⋅]/g, "*")
    .replace(/÷/g, "/")
    .replace(/\*\*/g, "^")
    .replace(/√/g, "sqrt")
    .replace(/∛/g, "cbrt")
    .replace(
      /[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,
      (power) => "^" + [...power].map((c) => "0123456789-+"["⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺".indexOf(c)]).join(""),
    )
    .replace(/\|([^|]+)\|/g, "abs($1)")
    .replace(/−/g, "-");
  const t = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const m = /^((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/.exec(s.slice(i));
    if (m) {
      if (t.at(-1)?.k === "n" || !Number.isFinite(Number(m[1])))
        throw Error("Check the number near " + m[1] + ".");
      t.push({ k: "n", v: parseFloat(m[1]) });
      i += m[1].length;
      continue;
    }
    if ("+-*/^()!,".includes(c)) {
      t.push({ k: c });
      i++;
      continue;
    }
    const nm = NAMES.find((n) => s.startsWith(n, i));
    if (nm) {
      t.push({ k: FN[nm] || BINARY[nm] ? "f" : "id", v: nm });
      i += nm.length;
      continue;
    }
    throw Error("I don’t understand “" + c + "”. Use x, numbers, + − * / ^ and brackets.");
  }
  return t;
}
export function compile(src) {
  const t = tokenize(src);
  let p = 0;
  if (!t.length) throw Error("Type a function first, like 0.5x");
  const pk = () => t[p] && t[p].k;
  const eat = (k) => {
    if (k === "," && pk() !== k) throw Error("A second argument is missing.");
    if (pk() !== k) throw Error("A closing bracket ) is missing.");
    p++;
  };
  function powerOf(a, b, from) {
    const constant = !t.slice(from, p).some((token) => token.v === "x");
    return (x) => realPower(a(x), b(x), constant);
  }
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
        a =
          k === "*"
            ? (x) => l(x) * b(x)
            : (x) => {
                const divisor = b(x);
                return divisor !== 0 && Number.isFinite(divisor) ? l(x) / divisor : NaN;
              };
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
      const from = p,
        b = unary();
      return powerOf(a, b, from);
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
      const binary = BINARY[tk.v];
      let exponent;
      if (pk() === "^") {
        p++;
        if (binary || pk() !== "n") throw Error("Use a number after the function power.");
        exponent = t[p++].v;
      }
      let a;
      if (pk() === "(") {
        p++;
        a = expr();
        if (binary) {
          eat(",");
          const from = p,
            b = expr();
          eat(")");
          if (tk.v === "pow") return powerOf(a, b, from);
          return (x) => {
            const left = a(x),
              right = b(x);
            return Number.isFinite(left) && Number.isFinite(right) ? binary(left, right) : NaN;
          };
        }
        eat(")");
      } else {
        if (binary) throw Error("Use two arguments in parentheses.");
        const first = t[p]?.k;
        a = unary();
        // With no parentheses, sin 2x means sin(2x). An explicit * ends the argument.
        if ((first === "n" || first === "-" || first === "+") && pk() === "id") {
          const coefficient = a,
            variable = power();
          a = (x) => coefficient(x) * variable(x);
        }
      }
      return (x) => {
        const argument = a(x);
        if (!Number.isFinite(argument)) return NaN;
        const result = f(argument);
        return exponent === undefined ? result : realPower(result, exponent);
      };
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
      pk() === ")" ? "There is an extra closing bracket )." : "I can’t read part of that.",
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
