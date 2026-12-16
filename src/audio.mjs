const $ = (id) => document.getElementById(id);
/* ---------- sound effects (made on the fly, no files) ---------- */
let AC = null;
try {
  if (localStorage.getItem("chalkCannons.mute") === "1")
    $("snd").checked = false;
} catch (e) {}
$("snd").addEventListener("change", () => {
  try {
    localStorage.setItem("chalkCannons.mute", $("snd").checked ? "0" : "1");
  } catch (e) {}
  if ($("snd").checked) {
    audio();
    SFX.pop(0);
  }
});
export function audio() {
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume().catch(() => {});
  } catch (e) {
    AC = null;
  }
  return AC;
}
const on = () => AC && $("snd").checked;
function tone(f1, f2, dur, type, vol, delay = 0) {
  if (!on()) return;
  try {
    const t = AC.currentTime + delay,
      o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(AC.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  } catch (e) {}
}
function noise(dur, vol, freq, delay = 0) {
  if (!on()) return;
  try {
    const t = AC.currentTime + delay,
      n = Math.floor(AC.sampleRate * dur),
      b = AC.createBuffer(1, n, AC.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = AC.createBufferSource(),
      f = AC.createBiquadFilter(),
      g = AC.createGain();
    s.buffer = b;
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = 0.8;
    g.gain.value = vol;
    s.connect(f);
    f.connect(g);
    g.connect(AC.destination);
    s.start(t);
  } catch (e) {}
}
export const SFX = {
  fire: () => {
    tone(880, 260, 0.16, "square", 0.05);
    noise(0.12, 0.12, 3000);
  },
  enemyFire: () => tone(420, 150, 0.2, "sawtooth", 0.04),
  pop: (n) => {
    const m = 1 + n * 0.26;
    tone(520 * m, 1560 * m, 0.09, "square", 0.09);
    tone(1300 * m, 180 * m, 0.3, "sawtooth", 0.06, 0.06);
    noise(0.25, 0.3, 2200, 0.02);
    if (n > 0) tone(1046 * m, 1046 * m, 0.18, "triangle", 0.08, 0.12);
  },
  rock: () => {
    noise(0.22, 0.5, 320);
    tone(140, 60, 0.18, "sine", 0.12);
  },
  bossHit: () => {
    tone(200, 70, 0.45, "sawtooth", 0.11);
    noise(0.4, 0.4, 700);
    tone(600, 900, 0.12, "square", 0.05, 0.08);
  },
  bossDown: () => {
    noise(0.6, 0.45, 500);
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      tone(f, f, 0.28, "square", 0.06, 0.15 + i * 0.12),
    );
  },
  hurt: () => {
    tone(330, 70, 0.45, "triangle", 0.18);
    noise(0.2, 0.25, 900);
  },
  win: () =>
    [659, 784, 1047].forEach((f, i) =>
      tone(f, f * 1.01, 0.2, "triangle", 0.11, i * 0.11),
    ),
};
document.addEventListener("pointerdown", audio, { once: true });
