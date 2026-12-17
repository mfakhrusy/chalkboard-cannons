const BOOK = [
  ["x", "A straight line. Up 1 for every 1 across."],
  ["0.5x", "The number in front is the slope: how steep."],
  ["-x", "A minus sign flips it downhill."],
  ["3", "Just a number makes a flat line. The cannon starts at y = 3."],
  ["x^2/10", "A U shape (parabola). Gets steeper and steeper."],
  ["-0.1x(x-14)", "An arch that lands back on 0 at x = 14."],
  ["x^3/400", "A cubic: flat at first, then shoots up fast."],
  ["3sin(x)", "Waves. The 3 sets how tall they are."],
  ["3cos(x)", "The same wave, but it starts at the top (y = 3), where the cannon starts."],
  ["sin(x/4)*6", "Dividing x stretches the wave: longer, slower waves."],
  ["tan(x/8)", "Tangent: rises slowly, then rockets up to a cliff near x = 12.6."],
  ["-tan(x/8)", "The same tangent flipped: a steep dive."],
  ["abs(x-8)", "A V shape with its corner at x = 8."],
  ["sqrt(x)", "Climbs fast at first, then slows down."],
  ["cbrt(x)*2", "Cube root: like sqrt, but gentler."],
  ["4log(x+1)", "Logarithm: climbs, but slower and slower."],
  ["exp(x/6)-1", "Exponential: grows faster and faster, like doubling."],
  ["4atan(x-10)", "An S-step: flat, a smooth jump at x = 10, flat again."],
  ["5tanh(x-10)+5", "Hyperbolic tangent: a sharper S-step that rises from 0 to 10 around x = 10."],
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
  ["floor(x/4)!", "Factorial stairs: 1, 1, 2, 6… each step much taller than the last."],
  ["3sign(x-12)", "A sudden cliff at x = 12: from -3 up to 3."],
];

export function examplesFor(wide) {
  return wide
    ? [
        ["sech(x+40)30", "A narrow bell at (−40, 30)."],
        ["30sech((x+40)/5)", "A wider bell with the same peak."],
        ["0", "A flat line along the horizontal axis."],
        ["0.5(x+60)", "Start at the cannon and rise one unit for every two across."],
        ["12sin((x+60)/6)", "A wave that starts at the cannon."],
        ["-0.01(x+60)(x-60)", "An arch peaking at (0, 36)."],
        ...BOOK.map(([f]) => [
          "4*(" + f.replace(/x(?!p)/g, "((x+60)/4)") + ")",
          "Classic shape scaled to Wide: " + f,
        ]),
      ]
    : BOOK;
}
