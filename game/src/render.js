// Orchard rendering: bright winter-morning sheet between apple-tree rows,
// fruit stones with stems and leaves, honey-lane brush trails labelled with
// their friction cut, a wooden scoreboard, and the keeper sweeping in frame.
import { SHEET, RING_RADII, distToButton, SWEEP_CUT } from "./physics.js";
import { SKIPS, VENUES, CARDS, UPGRADES, FEATS, MODES, SHOT_CALLS, COUNTS } from "./data.js";
import { makeRng } from "./rng.js";

export const W = 1280, H = 800;
const INK = "#3a2a1c", WOOD = "#7a4b26", WOOD_D = "#5d3719", CREAM = "#fff6e3";
const APPLE = "#c62f2f", PEAR = "#d9a51f";
const pebbles = (() => {
  const rng = makeRng(20261228), pts = [];
  for (let i = 0; i < 900; i++) pts.push([rng.range(SHEET.x0, SHEET.x1), rng.range(SHEET.y0, SHEET.y1), rng.range(0.6, 1.9)]);
  return pts;
})();
const cracks = (() => {
  const rng = makeRng(31337), lines = [];
  for (let i = 0; i < 16; i++) {
    let x = rng.range(190, 640), y = rng.range(150, 600);
    const pts = [[x, y]];
    const segs = 3 + Math.floor(rng.range(0, 3));
    for (let k = 0; k < segs; k++) { x += rng.range(18, 52); y += rng.range(-16, 16); pts.push([x, y]); }
    lines.push(pts);
  }
  return lines;
})();
const scratches = (() => {
  const rng = makeRng(777), lines = [];
  for (let i = 0; i < 46; i++) lines.push([rng.range(240, 980), rng.range(140, 610), rng.range(30, 130), rng.range(-0.06, 0.06)]);
  return lines;
})();

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = "left", weight = "700") {
  c.fillStyle = color; c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
// Draw text shrunk to fit maxW — status lines must never run under a panel.
function fitText(c, s, x, y, maxW, size, color, align = "center", weight = "700") {
  let sz = size;
  c.font = `${weight} ${sz}px Georgia, 'Times New Roman', serif`;
  const w = c.measureText(s).width;
  if (w > maxW) sz = Math.max(8.5, size * maxW / w);
  text(c, s, x, y, sz, color, align, weight);
}
// Small cream pill behind an ice label so trees/crates never eat the words.
function iceLabel(c, s, x, y, color) {
  c.font = "700 10.5px Georgia, 'Times New Roman', serif";
  const w = c.measureText(s).width + 16;
  rr(c, x - w / 2, y - 9, w, 18, 9);
  c.fillStyle = "rgba(255,248,234,.9)"; c.fill();
  c.strokeStyle = color; c.lineWidth = 1; c.stroke();
  text(c, s, x, y, 10.5, color, "center");
}
function panel(c, x, y, w, h) {
  c.save();
  c.shadowColor = "rgba(70,45,20,.35)"; c.shadowBlur = 10; c.shadowOffsetY = 3;
  rr(c, x, y, w, h, 12); c.fillStyle = "#f7ead0"; c.fill();
  c.restore();
  rr(c, x, y, w, h, 12); c.strokeStyle = WOOD; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = "rgba(122,75,38,.25)"; c.lineWidth = 1;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 6, y + (h / 4) * i); c.lineTo(x + w - 6, y + (h / 4) * i); c.stroke(); }
}
function button(c, G, id, x, y, w, h, label, active, sub) {
  const hover = G.hover === id;
  rr(c, x, y, w, h, 8);
  c.fillStyle = active ? "#b45309" : hover ? "#f3d9a4" : "#fff3d9"; c.fill();
  c.strokeStyle = active ? "#7c2d12" : WOOD; c.lineWidth = active ? 2.5 : 1.6; c.stroke();
  text(c, label, x + w / 2, y + h / 2 - (sub ? 7 : 0), sub ? 12.5 : 13, active ? "#fff7e0" : INK, "center");
  if (sub) text(c, sub, x + w / 2, y + h / 2 + 9, 9.5, active ? "#ffe9bd" : "#7a5a36", "center", "400");
  G.buttons.push({ id, x, y, w, h });
}
function tree(c, x, y, s, rng) {
  c.fillStyle = "rgba(90,110,140,.25)";
  c.beginPath(); c.ellipse(x + 6 * s, y + 26 * s, 30 * s, 8 * s, 0, 0, 7); c.fill();
  c.strokeStyle = "#5d3d22"; c.lineWidth = 5 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y + 24 * s); c.lineTo(x, y - 6 * s);
  c.moveTo(x, y + 4 * s); c.lineTo(x - 16 * s, y - 14 * s);
  c.moveTo(x, y + 2 * s); c.lineTo(x + 17 * s, y - 16 * s); c.stroke();
  const blobs = [[0, -22, 26], [-20, -10, 19], [20, -12, 20], [-8, -34, 18], [12, -32, 17]];
  for (const [bx, by, br] of blobs) {
    const g = c.createRadialGradient(x + bx * s - 6, y + by * s - 8, 3, x + bx * s, y + by * s, br * s);
    g.addColorStop(0, "#7fb069"); g.addColorStop(1, "#3e6b34");
    c.fillStyle = g; c.beginPath(); c.arc(x + bx * s, y + by * s, br * s, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.75)";
    c.beginPath(); c.ellipse(x + bx * s, y + (by - br * 0.55) * s, br * 0.62 * s, br * 0.3 * s, 0, 0, 7); c.fill();
  }
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 3 ? APPLE : PEAR;
    c.beginPath(); c.arc(x + rng.range(-24, 24) * s, y + rng.range(-38, -4) * s, 3.4 * s, 0, 7); c.fill();
  }
}
function barn(c, x, y, s) {
  c.fillStyle = "#a83a2e"; c.fillRect(x, y, 92 * s, 58 * s);
  c.fillStyle = "#7c2d22";
  c.beginPath(); c.moveTo(x - 8 * s, y); c.lineTo(x + 46 * s, y - 34 * s); c.lineTo(x + 100 * s, y); c.closePath(); c.fill();
  c.fillStyle = "rgba(255,255,255,.9)";
  c.beginPath(); c.moveTo(x - 8 * s, y); c.lineTo(x + 46 * s, y - 34 * s); c.lineTo(x + 100 * s, y);
  c.lineTo(x + 88 * s, y); c.lineTo(x + 46 * s, y - 25 * s); c.lineTo(x + 4 * s, y); c.closePath(); c.fill();
  c.fillStyle = "#5d2a1e"; c.fillRect(x + 34 * s, y + 22 * s, 26 * s, 36 * s);
  c.strokeStyle = "#f3d9a4"; c.lineWidth = 2.5 * s;
  c.strokeRect(x + 34 * s, y + 22 * s, 26 * s, 36 * s);
  c.beginPath(); c.moveTo(x + 34 * s, y + 22 * s); c.lineTo(x + 60 * s, y + 58 * s);
  c.moveTo(x + 60 * s, y + 22 * s); c.lineTo(x + 34 * s, y + 58 * s); c.stroke();
  c.fillStyle = "#fff3d9"; c.beginPath(); c.arc(x + 46 * s, y + 12 * s, 8 * s, 0, 7); c.fill();
  text(c, "CIDER", x + 46 * s, y + 12 * s, 8 * s, "#7c2d22", "center");
}
function barrel(c, x, y, s) {
  c.fillStyle = "#8a5a2b";
  c.beginPath(); c.ellipse(x, y, 15 * s, 19 * s, 0, 0, 7); c.fill();
  c.fillStyle = "#a9713a"; c.beginPath(); c.ellipse(x, y - 17 * s, 14 * s, 5 * s, 0, 0, 7); c.fill();
  c.strokeStyle = "#4a3220"; c.lineWidth = 2.4 * s;
  for (const dy of [-11, 0, 11]) { c.beginPath(); c.ellipse(x, y + dy * s, 15 * s, 4.5 * s, 0, 0.15, Math.PI - 0.15); c.stroke(); }
  c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.ellipse(x, y - 19 * s, 13 * s, 4 * s, 0, 0, 7); c.fill();
}
function crate(c, x, y, s, fruit) {
  c.fillStyle = "#b07a3f"; c.fillRect(x, y, 44 * s, 26 * s);
  c.strokeStyle = WOOD_D; c.lineWidth = 2 * s; c.strokeRect(x, y, 44 * s, 26 * s);
  c.beginPath(); c.moveTo(x, y + 13 * s); c.lineTo(x + 44 * s, y + 13 * s); c.stroke();
  for (let i = 0; i < 5; i++) {
    c.fillStyle = fruit; c.beginPath(); c.arc(x + (7 + i * 8) * s, y - 2 * s, 5.5 * s, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(x + (5 + i * 8) * s, y - 4 * s, 1.8 * s, 0, 7); c.fill();
  }
}

export function drawStone(c, s, scale = 1) {
  const r = SHEET.stoneR * scale;
  c.save(); c.translate(s.x, s.y);
  c.fillStyle = "rgba(60,80,110,.32)";
  c.beginPath(); c.ellipse(3, r * 0.72, r * 0.95, r * 0.34, 0, 0, 7); c.fill();
  const base = s.team === 0 ? APPLE : PEAR;
  const g = c.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.15, 0, 0, r * 1.05);
  g.addColorStop(0, s.team === 0 ? "#f0856b" : "#f6d365");
  g.addColorStop(0.55, base); g.addColorStop(1, s.team === 0 ? "#7c1d1d" : "#92600a");
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.strokeStyle = "rgba(70,40,20,.55)"; c.lineWidth = 1.6; c.stroke();
  // granite running band + speckles
  c.strokeStyle = "rgba(255,246,227,.65)"; c.lineWidth = r * 0.2;
  c.beginPath(); c.arc(0, 0, r * 0.78, 0, 7); c.stroke();
  const rng = makeRng(1000 + s.id * 17 + s.team * 131);
  c.fillStyle = "rgba(255,255,255,.5)";
  for (let i = 0; i < 9; i++) { const a = rng.range(0, 6.28), d = rng.range(0.2, 0.85) * r; c.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.6, 1.6); }
  // handle, stem and leaf — the fruit-stone signature
  c.rotate(s.angle || 0);
  c.strokeStyle = "#4a2c14"; c.lineWidth = r * 0.24; c.lineCap = "round";
  c.beginPath(); c.arc(0, 0, r * 0.42, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  c.strokeStyle = "#5d3d22"; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(0, -r * 0.55); c.quadraticCurveTo(r * 0.18, -r * 0.95, r * 0.34, -r * 1.12); c.stroke();
  c.fillStyle = "#4e7d3a";
  c.beginPath(); c.ellipse(r * 0.52, -r * 1.05, r * 0.34, r * 0.16, -0.5, 0, 7); c.fill();
  c.fillStyle = "rgba(255,255,255,.75)";
  c.beginPath(); c.ellipse(-r * 0.42, -r * 0.5, r * 0.3, r * 0.16, -0.7, 0, 7); c.fill();
  c.restore();
  if (s.counter) {
    c.strokeStyle = "#f59e0b"; c.lineWidth = 2.6;
    c.beginPath(); c.arc(s.x, s.y, r + 4.5, 0, 7); c.stroke();
  }
}

function drawKeeper(c, x, y, sweepPhase, team, label) {
  c.save(); c.translate(x, y);
  c.fillStyle = "rgba(60,80,110,.3)"; c.beginPath(); c.ellipse(2, 30, 20, 6, 0, 0, 7); c.fill();
  const sway = Math.sin(sweepPhase) * 7;
  // legs, coat, scarf, head, hat
  c.strokeStyle = "#4a3a5a"; c.lineWidth = 7; c.lineCap = "round";
  c.beginPath(); c.moveTo(-4, 12); c.lineTo(-9, 30); c.moveTo(5, 12); c.lineTo(11, 30); c.stroke();
  c.fillStyle = team === 0 ? "#9c2b2b" : "#b07d10";
  rr(c, -13, -14, 27, 30, 8); c.fill();
  c.fillStyle = "#f3d9a4"; c.fillRect(-13, -16, 27, 6);
  c.fillStyle = "#f0c297"; c.beginPath(); c.arc(0, -24, 10, 0, 7); c.fill();
  c.fillStyle = "#6b4423"; c.fillRect(-13, -33, 26, 5);
  rr(c, -8, -43, 16, 11, 4); c.fill();
  c.fillStyle = APPLE; c.beginPath(); c.arc(9, -38, 3.4, 0, 7); c.fill();
  // arms + broom sweeping ahead
  c.strokeStyle = team === 0 ? "#9c2b2b" : "#b07d10"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(8, -8); c.lineTo(24 + sway * 0.4, 6); c.stroke();
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(16 + sway * 0.3, -4); c.lineTo(38 + sway, 26); c.stroke();
  c.strokeStyle = "#d9a51f"; c.lineWidth = 5;
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(38 + sway, 26); c.lineTo(44 + sway + i * 4, 36); c.stroke();
  }
  c.restore();
  if (label) {
    rr(c, x - 52, y - 74, 104, 22, 11);
    c.fillStyle = "rgba(180,83,9,.94)"; c.fill();
    text(c, label, x, y - 63, 12.5, "#fff7e0", "center");
  }
}

function drawSheet(c, G) {
  const venue = VENUES[G.venue];
  // wooden border + ice
  rr(c, SHEET.x0 - 12, SHEET.y0 - 12, SHEET.x1 - SHEET.x0 + 24, SHEET.y1 - SHEET.y0 + 24, 18);
  c.fillStyle = WOOD; c.fill();
  rr(c, SHEET.x0 - 6, SHEET.y0 - 6, SHEET.x1 - SHEET.x0 + 12, SHEET.y1 - SHEET.y0 + 12, 14);
  c.fillStyle = "#96622f"; c.fill();
  const ice = c.createLinearGradient(SHEET.x0, SHEET.y0, SHEET.x1, SHEET.y1);
  ice.addColorStop(0, "#f4fbff"); ice.addColorStop(0.5, venue.tint); ice.addColorStop(1, "#eaf5fb");
  rr(c, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 10);
  c.fillStyle = ice; c.fill();
  c.save(); rr(c, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 10); c.clip();
  // sun sheen + pebble + scratches
  const sheen = c.createRadialGradient(330, 180, 40, 330, 180, 560);
  sheen.addColorStop(0, "rgba(255,236,170,.5)"); sheen.addColorStop(1, "rgba(255,236,170,0)");
  c.fillStyle = sheen; c.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  // morning light raking in from the left + ice cracks for left-half density
  const morning = c.createLinearGradient(SHEET.x0, SHEET.y0, 720, SHEET.y1);
  morning.addColorStop(0, "rgba(255,206,120,.34)");
  morning.addColorStop(0.55, "rgba(255,206,120,.10)");
  morning.addColorStop(1, "rgba(255,206,120,0)");
  c.fillStyle = morning; c.fillRect(SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0);
  c.strokeStyle = "rgba(110,155,190,.28)"; c.lineWidth = 1.2;
  for (const pts of cracks) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (const [px, py] of pts.slice(1)) c.lineTo(px, py);
    c.stroke();
  }
  c.fillStyle = `rgba(120,160,190,${0.10 + venue.pebble * 0.16})`;
  for (const [x, y, r] of pebbles) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(140,175,205,.35)"; c.lineWidth = 1;
  for (const [x, y, len, tilt] of scratches) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + len * tilt); c.stroke();
  }
  // centre line, hog line, tee line, back line
  c.strokeStyle = "rgba(90,130,170,.5)"; c.lineWidth = 2; c.setLineDash([10, 8]);
  c.beginPath(); c.moveTo(SHEET.x0 + 8, SHEET.teeY); c.lineTo(SHEET.x1 - 8, SHEET.teeY); c.stroke();
  c.setLineDash([]);
  c.strokeStyle = "#3b6ea5"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(SHEET.hogX, SHEET.y0); c.lineTo(SHEET.hogX, SHEET.y1); c.stroke();
  iceLabel(c, "HOG LINE", SHEET.hogX, SHEET.y0 + 36, "#3b6ea5");
  c.strokeStyle = "rgba(59,110,165,.65)"; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(SHEET.teeX, SHEET.y0); c.lineTo(SHEET.teeX, SHEET.y1); c.stroke();
  c.strokeStyle = "#b45309"; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(SHEET.backX, SHEET.y0); c.lineTo(SHEET.backX, SHEET.y1); c.stroke();
  iceLabel(c, "BACK", SHEET.backX - 24, 556, "#b45309");
  // free-guard zone tint
  c.fillStyle = "rgba(245,158,11,.08)";
  c.fillRect(SHEET.hogX, SHEET.teeY - SHEET.houseR, SHEET.teeX - SHEET.houseR - SHEET.hogX, SHEET.houseR * 2);
  iceLabel(c, "FREE-GUARD ZONE", (SHEET.hogX + SHEET.teeX - SHEET.houseR) / 2, SHEET.teeY + SHEET.houseR - 14, "#92600a");
  // house rings: standard blue outer / cream / orchard red / cream button
  const ringCols = ["#2f6fb2", "#fff8ea", "#c0392b", "#fff8ea"];
  RING_RADII.forEach((r, i) => {
    c.fillStyle = ringCols[i];
    c.beginPath(); c.arc(SHEET.teeX, SHEET.teeY, r, 0, 7); c.fill();
    c.strokeStyle = "rgba(90,60,30,.35)"; c.lineWidth = 1.6; c.stroke();
  });
  c.fillStyle = "#c0392b"; c.beginPath(); c.arc(SHEET.teeX, SHEET.teeY, 5, 0, 7); c.fill();
  iceLabel(c, "BUTTON", SHEET.teeX, SHEET.teeY + SHEET.houseR + 17, "#7c2d22");
  // hack
  c.fillStyle = "#334155"; rr(c, SHEET.hackX - 26, SHEET.teeY - 8, 34, 16, 4); c.fill();
  iceLabel(c, "HACK", SHEET.hackX - 9, SHEET.teeY + 28, "#475569");
  c.fillStyle = "rgba(90,130,90,.07)";
  for (let i = 0; i < 6; i++) c.fillRect(SHEET.x0, SHEET.y0 + 40 + i * 84, SHEET.x1 - SHEET.x0, 30);
  c.save(); c.translate(332, 492); c.globalAlpha = 0.15;
  c.fillStyle = "#c0392b"; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
  c.strokeStyle = "#5d3d22"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(8, -48, 18, -54); c.stroke();
  c.fillStyle = "#4e7d3a"; c.beginPath(); c.ellipse(28, -50, 17, 8, -0.5, 0, 7); c.fill();
  c.restore();
  text(c, "CIDER ORCHARD", 332, 544, 13, "rgba(107,45,18,.4)", "center");
  // honey lanes (brush trails) under the stones: translucent amber ribbons
  // with a highlight edge and drip dots, ice showing through — not planks.
  for (let li = 0; li < G.lanes.length; li++) {
    const lane = G.lanes[li];
    const ex = lane.x + lane.dx * lane.len, ey = lane.y + lane.dy * lane.len;
    const px = -lane.dy, py = lane.dx; // perpendicular
    const hw = lane.w * 0.95;
    const longLane = lane.len > 90;
    if (longLane) {
      const grad = c.createLinearGradient(lane.x, lane.y, ex, ey);
      grad.addColorStop(0, "rgba(224,132,14,.5)");
      grad.addColorStop(0.6, "rgba(238,160,32,.42)");
      grad.addColorStop(1, "rgba(248,190,74,.27)");
      c.fillStyle = grad;
    } else {
      // short painted segments overlap neighbours: flat low alpha so the
      // joins melt into one ribbon instead of beading
      c.fillStyle = "rgba(240,165,40,.34)";
    }
    // wavy liquid edges: width breathes along the ribbon
    const segs = 9;
    c.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const wob = hw * (longLane ? 0.8 + 0.2 * Math.sin(t * 8.5 + li * 1.7) : 0.94) * (0.78 + 0.22 * t);
      const vx = lane.x + lane.dx * lane.len * t + px * wob;
      const vy = lane.y + lane.dy * lane.len * t + py * wob;
      if (i === 0) c.moveTo(vx, vy); else c.lineTo(vx, vy);
    }
    for (let i = segs; i >= 0; i--) {
      const t = i / segs;
      const wob = hw * (longLane ? 0.8 + 0.2 * Math.cos(t * 7.5 + li * 2.3) : 0.94) * (0.78 + 0.22 * t);
      c.lineTo(lane.x + lane.dx * lane.len * t - px * wob,
               lane.y + lane.dy * lane.len * t - py * wob);
    }
    c.closePath(); c.fill();
    if (longLane) {
      c.beginPath(); c.arc(ex, ey, hw * 0.92, 0, 7); c.fill();
      c.beginPath(); c.arc(lane.x, lane.y, hw * 0.78, 0, 7); c.fill();
    }
    // glossy highlight streak along the upper edge
    c.strokeStyle = longLane ? "rgba(255,228,158,.6)" : "rgba(255,228,158,.35)";
    c.lineWidth = 3; c.lineCap = "round";
    c.beginPath();
    c.moveTo(lane.x + px * hw * 0.42, lane.y + py * hw * 0.42);
    c.lineTo(ex + px * hw * 0.42, ey + py * hw * 0.42);
    c.stroke();
    // centre grain
    c.strokeStyle = "rgba(180,96,10,.28)"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(lane.x, lane.y); c.lineTo(ex, ey); c.stroke();
    // honey drips along both edges (deterministic per lane)
    const drng = makeRng(7000 + li * 131 + Math.round(lane.x) * 7 + Math.round(lane.y));
    c.fillStyle = "rgba(214,120,12,.34)";
    for (let i = 0; i < (longLane ? 6 : 2); i++) {
      const t = drng.range(0.06, 0.96), side = i % 2 ? 1 : -1;
      const dxp = lane.x + lane.dx * lane.len * t + px * hw * side * drng.range(0.85, 1.12);
      const dyp = lane.y + lane.dy * lane.len * t + py * hw * side * drng.range(0.85, 1.12);
      c.beginPath(); c.arc(dxp, dyp, drng.range(1.8, 3.8), 0, 7); c.fill();
    }
  }
  c.restore();
  // stones, aim guide, keeper
  if (G.phase === "aim" && G.predicted && G.predicted.length > 1) {
    c.fillStyle = "rgba(180,83,9,.8)";
    G.predicted.forEach((p, i) => {
      if (i % 2) return;
      c.beginPath(); c.arc(p.x, p.y, 3.2, 0, 7); c.fill();
    });
    const end = G.predicted[G.predicted.length - 1];
    c.strokeStyle = "#b45309"; c.lineWidth = 2.4;
    c.beginPath(); c.arc(end.x, end.y, SHEET.stoneR + 3, 0, 7); c.stroke();
    c.strokeStyle = "rgba(180,83,9,.55)"; c.setLineDash([5, 6]);
    c.beginPath(); c.arc(G.aim.x, G.aim.y, 17, 0, 7); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(G.aim.x - 24, G.aim.y); c.lineTo(G.aim.x + 24, G.aim.y);
    c.moveTo(G.aim.x, G.aim.y - 24); c.lineTo(G.aim.x, G.aim.y + 24); c.stroke();
  }
  const sorted = G.stones.filter((s) => !s.dead).slice().sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(c, s);
  if (G.activeStone && !G.activeStone.dead && G.phase === "sliding") {
    const s = G.activeStone;
    drawKeeper(c, s.x - 34, s.y - 46, G.time * (6 + G.sweepPower * 16), s.team,
      G.sweepPower > 0.12 ? `+${Math.round(G.sweepPower * SWEEP_CUT * 100)}% SWEEP` : null);
    // brush spray
    if (G.sweepPower > 0.15) {
      c.fillStyle = "rgba(255,255,255,.85)";
      const rng = makeRng(Math.floor(G.time * 24) + 5);
      for (let i = 0; i < 14; i++) {
        c.beginPath();
        c.arc(s.x + 18 + rng.range(-16, 26), s.y + rng.range(-20, 20), rng.range(1, 3), 0, 7); c.fill();
      }
    }
  } else if (G.phase === "aim") {
    drawKeeper(c, SHEET.hackX - 44, SHEET.teeY - 52, G.time * 2, G.turn, null);
  }
  // friction pills float above their lane, complete, unclipped, de-overlapped
  const pillRects = [];
  for (const lane of G.lanes.filter((l) => l.label).slice(-3)) {
    const label = `HONEY −${Math.round(lane.strength * 100)}% FRICTION`;
    c.font = "700 10px Georgia, 'Times New Roman', serif";
    const pw = c.measureText(label).width + 20;
    let mx = lane.x + lane.dx * lane.len * 0.42;
    let my = lane.y + lane.dy * lane.len * 0.42 - lane.w - 17;
    mx = Math.max(SHEET.x0 + pw / 2 + 6, Math.min(SHEET.x1 - pw / 2 - 6, mx));
    my = Math.max(SHEET.y0 + 15, Math.min(SHEET.y1 - 15, my));
    for (const r of pillRects) {
      if (Math.abs(mx - r.x) < (pw + r.w) / 2 + 4 && Math.abs(my - r.y) < 24) my = r.y - 24;
    }
    my = Math.max(SHEET.y0 + 15, my);
    pillRects.push({ x: mx, y: my, w: pw });
    c.save();
    c.shadowColor = "rgba(90,50,10,.35)"; c.shadowBlur = 5; c.shadowOffsetY = 2;
    rr(c, mx - pw / 2, my - 10, pw, 20, 10);
    c.fillStyle = "rgba(146,64,14,.94)"; c.fill();
    c.restore();
    rr(c, mx - pw / 2, my - 10, pw, 20, 10);
    c.strokeStyle = "rgba(255,240,210,.85)"; c.lineWidth = 1.2; c.stroke();
    text(c, label, mx, my, 10, "#fff3d9", "center");
  }
  for (const p of G.particles) {
    c.fillStyle = p.color; c.globalAlpha = Math.max(0, p.life);
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  for (const f of G.floaters) {
    text(c, f.text, f.x, f.y, 15, f.color, "center");
  }
}

function drawTopBar(c, G) {
  const g = c.createLinearGradient(0, 0, 0, 104);
  g.addColorStop(0, "#ffe9b8"); g.addColorStop(1, "#f7d9a0");
  c.fillStyle = g; c.fillRect(0, 0, W, 104);
  c.fillStyle = WOOD; c.fillRect(0, 100, W, 5);
  const sun = c.createRadialGradient(1210, 26, 6, 1210, 26, 90);
  sun.addColorStop(0, "rgba(255,214,90,.95)"); sun.addColorStop(1, "rgba(255,214,90,0)");
  c.fillStyle = sun; c.fillRect(1100, 0, 180, 104);
  c.fillStyle = "#f7b733"; c.beginPath(); c.arc(1210, 26, 21, 0, 7); c.fill();
  text(c, "CIDER ORCHARD CURLING", 18, 27, 27, "#6b2d12");
  text(c, "Sweep a glowing honey lane — later stones ride it faster.  Apple vs Pear on the frozen pond.", 19, 54, 13.5, "#7a4b26", "left", "400");
  fitText(c, `${COUNTS.skips} rival skips · ${COUNTS.venues} sheets · ${COUNTS.cards} cards · ${COUNTS.upgrades} upgrades · ${COUNTS.feats} feats · ${COUNTS.trials} trials · ${COUNTS.modes} modes · ${COUNTS.shots} shot calls · 8 ends`, 19, 78, 806, 12.5, "#92600a", "left");
  // end / hammer / score plaque
  rr(c, 838, 10, 330, 84, 12); c.fillStyle = "#5d3719"; c.fill();
  rr(c, 842, 14, 322, 76, 10); c.fillStyle = "#fff6e3"; c.fill();
  text(c, G.mode === "trials" ? `TRIAL ${G.trialIdx + 1}/24` : `END ${Math.min(G.end, G.endsTotal)} OF ${G.endsTotal}`, 1003, 30, 15, "#6b2d12", "center");
  text(c, `APPLE ${G.score[0]}  —  ${G.score[1]} PEAR`, 1003, 55, 21, INK, "center");
  fitText(c, `HAMMER: ${G.hammer === 0 ? "APPLE (you)" : "PEAR (" + SKIPS[G.skip].name + ")"}  ·  ${G.weather.name}`, 1003, 78, 314, 11.5, "#92600a");
}

function drawLeftPanel(c, G) {
  panel(c, 12, 116, 144, 518);
  text(c, "MODES", 84, 134, 13, WOOD_D, "center");
  MODES.forEach((m, i) => {
    button(c, G, "mode:" + m.id, 20, 146 + i * 46, 128, 40, m.name, G.mode === m.id, m.blurb);
  });
  const venue = VENUES[G.venue];
  text(c, "SHEET", 84, 344, 13, WOOD_D, "center");
  fitText(c, venue.name, 84, 364, 134, 12.5, INK);
  text(c, `ice ×${venue.ice.toFixed(2)} · curl ×${venue.curl.toFixed(2)}`, 84, 382, 11, "#7a5a36", "center", "400");
  text(c, `pebble ${Math.round(venue.pebble * 100)}%`, 84, 398, 11, "#7a5a36", "center", "400");
  button(c, G, "venue", 20, 410, 128, 30, "Change sheet ▸", false);
  const skip = SKIPS[G.skip];
  text(c, "RIVAL SKIP", 84, 460, 13, WOOD_D, "center");
  fitText(c, skip.name, 84, 479, 134, 12, INK);
  text(c, `draw ${skip.draw} · hit ${skip.takeout} · sweep ${skip.sweep}`, 84, 496, 10.5, "#7a5a36", "center", "400");
  fitText(c, skip.style, 84, 512, 134, 10, "#92600a", "center", "400");
  button(c, G, "ladder", 20, 524, 128, 30, "Ladder & cards (L)", G.overlay === "ladder");
  text(c, `🪙 ${G.coins} cider coins`, 84, 572, 12.5, "#92600a", "center");
  text(c, `feats ${G.feats.size}/9 · upgrades ${G.upgradesOwned.size}/9`, 84, 592, 10.5, "#7a5a36", "center", "400");
  button(c, G, "help", 20, 602, 128, 26, "How to play (H)", G.overlay === "help");
}

function drawRightPanel(c, G) {
  panel(c, 1024, 116, 244, 518);
  text(c, "SCOREBOARD", 1146, 134, 13, WOOD_D, "center");
  // stones remaining pips
  for (let team = 0; team < 2; team++) {
    const y = 156 + team * 26;
    text(c, team === 0 ? "APPLE" : "PEAR", 1038, y, 12, team === 0 ? APPLE : "#92600a");
    const thrownBy = G.stones.filter((s) => s.team === team).length;
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i < 8 - thrownBy ? (team === 0 ? APPLE : PEAR) : "rgba(120,90,60,.25)";
      c.beginPath(); c.arc(1106 + i * 19, y, 7, 0, 7); c.fill();
      c.fillStyle = "#4e7d3a"; c.fillRect(1106 + i * 19 - 1, y - 11, 3, 5);
    }
  }
  text(c, G.phase === "aim" ? "YOUR SHOT — pick a call:" :
    G.phase === "sliding" ? "SWEEP! Wiggle mouse / hold SPACE" :
    G.phase === "ai" ? `${SKIPS[G.skip].name} is thinking…` : "—", 1146, 222, 12, "#6b2d12", "center");
  SHOT_CALLS.forEach((shot, i) => {
    const x = 1034 + (i % 2) * 118, y = 234 + Math.floor(i / 2) * 42;
    button(c, G, "shot:" + shot.id, x, y, 112, 36, `${shot.key} ${shot.name}`, G.aim.call === shot.id,
      `weight ×${shot.power.toFixed(2)}`);
  });
  fitText(c, SHOT_CALLS.find((s) => s.id === G.aim.call).blurb, 1146, 368, 230, 10.5, "#7a5a36", "center", "400");
  // weight + curl meters
  text(c, "WEIGHT", 1038, 392, 11, WOOD_D);
  rr(c, 1096, 385, 158, 13, 6); c.fillStyle = "#e8d5ae"; c.fill();
  rr(c, 1096, 385, 158 * Math.min(1, G.aim.power), 13, 6); c.fillStyle = "#b45309"; c.fill();
  text(c, "CURL", 1038, 416, 11, WOOD_D);
  rr(c, 1096, 409, 158, 13, 6); c.fillStyle = "#e8d5ae"; c.fill();
  c.fillStyle = "#3b6ea5";
  const curlX = 1096 + 79 + G.aim.spin * 62;
  c.beginPath(); c.arc(curlX, 415.5, 8, 0, 7); c.fill();
  text(c, G.aim.spin > 0 ? "in-turn ↷" : "out-turn ↶", 1175, 416, 10.5, "#3b6ea5", "center", "400");
  // strategy hand
  text(c, "STRATEGY CARD (play 1)", 1146, 444, 11.5, WOOD_D, "center");
  G.hand.forEach((cardIdx, i) => {
    const card = CARDS[cardIdx];
    const x = 1034 + i * 78;
    const active = G.playedCard === cardIdx;
    rr(c, x, 454, 72, 86, 8);
    c.fillStyle = active ? "#fde68a" : "#fffaf0"; c.fill();
    c.strokeStyle = active ? "#b45309" : WOOD; c.lineWidth = active ? 2.6 : 1.5; c.stroke();
    text(c, "★".repeat(card.tier), x + 36, 466, 11, "#b45309", "center");
    wrapText(c, card.name, x + 36, 482, 66, 11, INK);
    wrapText(c, card.blurb, x + 36, 514, 64, 9, "#7a5a36");
    G.buttons.push({ id: "card:" + cardIdx, x, y: 454, w: 72, h: 86 });
  });
  // sweep meter
  text(c, "SWEEP", 1038, 562, 11, WOOD_D);
  rr(c, 1096, 555, 158, 13, 6); c.fillStyle = "#e8d5ae"; c.fill();
  rr(c, 1096, 555, 158 * G.sweepPower, 13, 6); c.fillStyle = "#f59e0b"; c.fill();
  button(c, G, "throw", 1034, 578, 224, 44, G.phase === "aim" ? "THROW  (click sheet / SPACE)" : "…", G.phase === "aim");
}

function wrapText(c, s, cx, y, maxW, size, color) {
  c.font = `700 ${size}px Georgia, serif`;
  const words = s.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    if (c.measureText(line + " " + word).width > maxW && line) {
      text(c, line, cx, yy, size, color, "center"); yy += size + 2; line = word;
    } else line = line ? line + " " + word : word;
  }
  if (line) text(c, line, cx, yy, size, color, "center");
  return yy;
}

function drawBottom(c, G) {
  panel(c, 12, 646, 1256, 142);
  // end calendar + weather
  text(c, "ENDS", 30, 668, 12, WOOD_D);
  for (let i = 0; i < 8; i++) {
    const x = 78 + i * 55, w = G.weatherList[i];
    const current = i === G.end - 1 && G.mode !== "trials";
    rr(c, x, 652, 50, 40, 8);
    c.fillStyle = current ? "#fde68a" : "#fffaf0"; c.fill();
    c.strokeStyle = current ? "#b45309" : "rgba(122,75,38,.5)"; c.lineWidth = current ? 2.4 : 1.2; c.stroke();
    text(c, `E${i + 1}`, x + 25, 663, 11.5, INK, "center");
    text(c, w ? w.name.split(" ").pop() : "—", x + 25, 680, 9.5, "#7a5a36", "center", "400");
    const led = G.ledger[i];
    if (led) text(c, `${led[0]}–${led[1]}`, x + 25, 704, 11, "#6b2d12", "center");
  }
  text(c, `${G.weather.name}: ${G.weather.blurb}`, 78, 726, 11.5, "#92600a");
  // message + challenge board
  fitText(c, G.message, 664, 668, 264, 15.5, "#6b2d12");
  fitText(c, G.subMessage, 664, 692, 264, 11.5, "#7a5a36", "center", "400");
  rr(c, 806, 652, 452, 62, 10); c.fillStyle = "#fff3d9"; c.fill();
  c.strokeStyle = WOOD; c.lineWidth = 1.6; c.stroke();
  text(c, "TODAY'S ORCHARD CHALLENGE", 1032, 666, 11, WOOD_D, "center");
  text(c, G.challenge.text, 1032, 686, 12.5, INK, "center");
  text(c, `reward 🪙 ${G.challenge.reward} · progress ${G.challenge.progress}/${G.challenge.goal}`, 1032, 703, 11, "#92600a", "center", "400");
  fitText(c, "Mouse aim · wheel / W,S weight · A,D curl · 1–6 shot call · click/SPACE throw · sweep: wiggle mouse or hold SPACE · L ladder · B ledger · R restart end · M mute",
    640, 748, 1230, 12, "#5d4a30", "center", "400");
  fitText(c, `24 skips · 12 sheets · 36 cards · 9 upgrades · 9 feats · 24 trials · 4 modes · 6 shot calls · honey lanes stay all end`,
    640, 772, 1230, 12.5, "#92600a");
}

function drawLadder(c, G) {
  c.fillStyle = "rgba(58,38,18,.45)"; c.fillRect(0, 0, W, H);
  panel(c, 60, 36, 1160, 728);
  text(c, "CAREER LADDER — 24 RIVAL SKIPS OF THE ORCHARD", 640, 64, 21, "#6b2d12", "center");
  text(c, `Beat them in order. You are at #${Math.min(G.careerIdx + 1, 24)} · coins 🪙 ${G.coins} · click a skip to challenge now`, 640, 88, 12.5, "#7a5a36", "center", "400");
  SKIPS.forEach((skip, i) => {
    const x = 84 + (i % 6) * 188, y = 104 + Math.floor(i / 6) * 92;
    const beaten = i < G.careerIdx, current = i === G.careerIdx;
    rr(c, x, y, 178, 84, 10);
    c.fillStyle = current ? "#fde68a" : beaten ? "#e7f0d8" : "#fffaf0"; c.fill();
    c.strokeStyle = current ? "#b45309" : "rgba(122,75,38,.55)"; c.lineWidth = current ? 2.6 : 1.3; c.stroke();
    c.fillStyle = skip.fruit === "Apple" ? APPLE : PEAR;
    c.beginPath(); c.arc(x + 17, y + 17, 7, 0, 7); c.fill();
    c.strokeStyle = "#5d3d22"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x + 17, y + 11); c.quadraticCurveTo(x + 19, y + 7, x + 21, y + 6); c.stroke();
    c.fillStyle = "#4e7d3a";
    c.beginPath(); c.ellipse(x + 22, y + 8, 4.4, 2.1, -0.5, 0, 7); c.fill();
    text(c, `#${i + 1} ${skip.name}`, x + 94, y + 16, 12.5, INK, "center");
    text(c, `${skip.fruit} · draw ${skip.draw} hit ${skip.takeout} sweep ${skip.sweep}`, x + 89, y + 35, 10.5, "#7a5a36", "center", "400");
    text(c, skip.style, x + 89, y + 52, 10, "#92600a", "center", "400");
    text(c, beaten ? "✓ beaten" : `prize 🪙 ${skip.prize}`, x + 89, y + 70, 10.5, beaten ? "#4e7d3a" : "#92600a", "center");
    G.buttons.push({ id: "skip:" + i, x, y, w: 178, h: 84 });
  });
  text(c, "36 STRATEGY CARDS — 12 orchard tricks × 3 tiers (play one before any throw)", 640, 492, 14, "#6b2d12", "center");
  CARDS.forEach((card, i) => {
    const x = 84 + (i % 12) * 94, y = 506 + Math.floor(i / 12) * 44;
    rr(c, x, y, 88, 38, 7);
    c.fillStyle = card.tier === 3 ? "#fef3c7" : "#fffaf0"; c.fill();
    c.strokeStyle = "rgba(122,75,38,.5)"; c.lineWidth = 1.1; c.stroke();
    text(c, { sweep: "≋", lane: "●", aim: "◎", weight: "◆", curl: "↻", brake: "■",
      root: "♣", mass: "⬣", steer: "➤", sweep2: "≋", luck: "✦", guide: "☰" }[card.kind] || "●",
      x + 13, y + 11, 10, "#92600a", "center");
    text(c, "★".repeat(card.tier), x + 50, y + 10, 9, "#b45309", "center");
    wrapText(c, card.name, x + 44, y + 24, 84, 9.5, INK);
  });
  text(c, "UPGRADES (click to buy) & FEATS", 640, 652, 14, "#6b2d12", "center");
  UPGRADES.forEach((u, i) => {
    const x = 84 + (i % 9) * 126, y = 664;
    const owned = G.upgradesOwned.has(u.id);
    rr(c, x, y, 120, 56, 8);
    c.fillStyle = owned ? "#e7f0d8" : "#fffaf0"; c.fill();
    c.strokeStyle = owned ? "#4e7d3a" : "rgba(122,75,38,.55)"; c.lineWidth = 1.3; c.stroke();
    wrapText(c, u.name, x + 60, y + 14, 112, 10, INK);
    text(c, owned ? "owned ✓" : `🪙 ${u.cost}`, x + 60, y + 44, 10.5, owned ? "#4e7d3a" : "#92600a", "center");
    G.buttons.push({ id: "upgrade:" + u.id, x, y, w: 120, h: 56 });
  });
  text(c, FEATS.map((f) => `${G.feats.has(f.id) ? "★" : "☆"} ${f.name}`).join("   "), 640, 742, 11.5, "#7a5a36", "center", "400");
  button(c, G, "close", 1170, 48, 36, 32, "✕", false);
}

function drawLedger(c, G) {
  c.fillStyle = "rgba(58,38,18,.45)"; c.fillRect(0, 0, W, H);
  panel(c, 290, 70, 700, 660);
  text(c, G.ledgerTitle || "END LEDGER", 640, 106, 23, "#6b2d12", "center");
  text(c, G.ledgerSub || "", 640, 132, 13, "#7a5a36", "center", "400");
  // table header + rows
  const x0 = 370, colW = [110, 130, 130, 210];
  let y = 168;
  ["END", "APPLE", "PEAR", "WEATHER / NOTE"].forEach((h, i) => {
    text(c, h, x0 + colW.slice(0, i).reduce((a, b) => a + b, 0) + colW[i] / 2, y, 12.5, WOOD_D, "center");
  });
  y += 16; c.strokeStyle = WOOD; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 580, y); c.stroke();
  for (let i = 0; i < 8; i++) {
    y += 38;
    const led = G.ledger[i];
    if (i % 2 === 0) { c.fillStyle = "rgba(245,158,11,.10)"; c.fillRect(x0, y - 16, 580, 34); }
    text(c, `End ${i + 1}`, x0 + 55, y, 13.5, INK, "center");
    text(c, led ? String(led[0]) : "·", x0 + 175, y, 15, APPLE, "center");
    text(c, led ? String(led[1]) : "·", x0 + 305, y, 15, "#92600a", "center");
    text(c, G.weatherList[i] ? G.weatherList[i].name : "", x0 + 475, y, 12, "#7a5a36", "center", "400");
  }
  y += 44; c.strokeStyle = WOOD; c.beginPath(); c.moveTo(x0, y - 18); c.lineTo(x0 + 580, y - 18); c.stroke();
  text(c, `TOTAL   APPLE ${G.score[0]} — ${G.score[1]} PEAR`, 640, y + 8, 19, "#6b2d12", "center");
  text(c, `Next: ${G.nextMatchText || "the orchard awaits"}`, 640, y + 42, 13, "#7a5a36", "center", "400");
  text(c, `Career #${Math.min(G.careerIdx + 1, 24)}/24 · coins 🪙 ${G.coins} · feats ${G.feats.size}/9 · upgrades ${G.upgradesOwned.size}/9`, 640, y + 66, 12.5, "#92600a", "center");
  button(c, G, "ledger-next", 500, 648, 280, 48, G.ledgerButton || "Continue ▸", true);
  button(c, G, "close", 940, 84, 36, 32, "✕", false);
}

function drawHelp(c, G) {
  c.fillStyle = "rgba(58,38,18,.45)"; c.fillRect(0, 0, W, H);
  panel(c, 300, 90, 680, 620);
  text(c, "HOW TO CURL THE ORCHARD", 640, 126, 22, "#6b2d12", "center");
  const lines = [
    ["Goal", "8 ends, 8 stones each per end. Closest stone to the button scores;",
    "", "every stone nearer than their best adds a point. Hammer = last stone."],
    ["Throw", "Mouse aims, wheel / W,S sets weight, A,D picks curl, 1–6 shot call,"],
    ["", "click the sheet or SPACE to deliver. Dotted line previews the path."],
    ["Sweep", "While your stone slides, wiggle the mouse or hold SPACE. Sweeping"],
    ["", "cuts friction, holds the line — and paints a HONEY LANE on the ice."],
    ["Honey", "Lanes stay all end, labelled with their friction cut. Later stones"],
    ["", "riding a lane run faster and steer along its grain. Plan lanes!"],
    ["Rules", "Free-guard zone: first 5 stones, guards can't be removed — the"],
    ["", "shooter is taken off and the guard restored. Hog-line stones die."],
    ["Cards", "Play 1 of 3 strategy cards before a throw (36 in the deck)."],
    ["Modes", "Championship · Career Ladder (24 skips) · Trials (24) · Endless."],
    ["Keys", "L ladder & cards · B ledger · R restart end · M mute · H help"],
  ];
  let y = 168;
  for (const [k, v] of lines) {
    if (k) text(c, k, 360, y, 13.5, "#b45309");
    text(c, v, 440, y, 13, INK, "left", "400");
    y += 30;
  }
  button(c, G, "close", 560, 640, 160, 44, "Back to ice ▸", true);
}

export function drawScene(c, G) {
  G.buttons = [];
  // snowy orchard backdrop
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#fdf3d8"); bg.addColorStop(0.35, "#eef6fb"); bg.addColorStop(1, "#dfeef7");
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.8)";
  const rng = makeRng(4242);
  for (let i = 0; i < 130; i++) { c.beginPath(); c.arc(rng.range(0, W), rng.range(104, H), rng.range(1, 2.6), 0, 7); c.fill(); }
  drawSheet(c, G);
  // orchard dressing over the sheet borders: tree rows, barn, barrels, crates
  const trng = makeRng(99);
  for (let i = 0; i < 8; i++) tree(c, 300 + i * 96, 122, 0.58, trng);
  for (let i = 0; i < 8; i++) tree(c, 348 + i * 96, 630, 0.54, trng);
  barn(c, 176, 128, 0.66);
  barrel(c, 196, 606, 0.95); barrel(c, 986, 150, 0.95);
  crate(c, 224, 592, 0.95, APPLE); crate(c, 930, 592, 0.95, PEAR);
  drawTopBar(c, G);
  drawLeftPanel(c, G);
  drawRightPanel(c, G);
  drawBottom(c, G);
  if (G.overlay === "ladder") drawLadder(c, G);
  else if (G.overlay === "ledger") drawLedger(c, G);
  else if (G.overlay === "help") drawHelp(c, G);
}
