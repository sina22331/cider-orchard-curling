// Procedural orchard audio: a gentle plucked folk loop, stone rumble,
// granite clacks and brush swishes. All WebAudio, no files, mutable with M.
let ctx = null, master = null, muted = false, musicTimer = null, step = 0;
let rumbleGain = null, rumbleSrc = null;

const MELODY = [392, 440, 494, 587, 494, 440, 392, 330, 349, 392, 440, 392, 330, 294, 330, 392];
const BASS = [196, 147, 175, 196];

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startMusic(); startRumble();
  } catch (e) { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function pluck(freq, vol, dur) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "triangle"; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g); g.connect(master);
  o.start(); o.stop(ctx.currentTime + dur);
}
function startMusic() {
  musicTimer = setInterval(() => {
    if (!ctx || muted) return;
    pluck(MELODY[step % MELODY.length], 0.05, 0.9);
    if (step % 4 === 0) pluck(BASS[(step / 4) % BASS.length | 0], 0.07, 1.6);
    step++;
  }, 430);
}
function startRumble() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3; }
  rumbleSrc = ctx.createBufferSource(); rumbleSrc.buffer = buf; rumbleSrc.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 320;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
  rumbleSrc.connect(filter); filter.connect(rumbleGain); rumbleGain.connect(master);
  rumbleSrc.start();
}
export function setRumble(level) {
  if (rumbleGain) rumbleGain.gain.setTargetAtTime(Math.min(0.22, level), ctx.currentTime, 0.08);
}
export function clack(power) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(1900 + power * 900, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.07);
  g.gain.setValueAtTime(0.12 + power * 0.2, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
  o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + 0.12);
}
export function swish(power) {
  if (!ctx || muted || power < 0.15) return;
  const len = ctx.sampleRate * 0.12;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2600;
  const g = ctx.createGain(); g.gain.value = power * 0.05;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
export function chime(win) {
  if (!ctx || muted) return;
  (win ? [523, 659, 784, 1046] : [392, 349, 330, 262]).forEach((f, i) =>
    setTimeout(() => pluck(f, 0.09, 1.1), i * 130));
}
