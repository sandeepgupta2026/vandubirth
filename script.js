const WORDS = [
  "Happy Birthday", "Happy Birthday Sister 🎂", "My Sweet Sister 💗", "Sister Forever 💖",
  "My First Friend 🎀", "Happy Birthday Cousin 🌷", "Cousin by birth, sister by heart 🌸",
  "Childhood Memories ✨", "Happy Birthday Bestie 🎉", "Best Friend Forever 🫶",
  "Friends for Life 🤝", "You mean so much to me", "Forever 💖", "Keep Smiling ✨"
];
const CAPTIONS = ["Where our story began 🎀", "That smile ✨", "Partners in mischief 😄", "Laughing way too much", "Memories I keep close",
  "You, being wonderful 🌸", "Our kind of fun", "Always on your side 🤝", "Together, always 💖"];
const $ = s => document.querySelector(s);
const canvas = $("#sky"), ctx = canvas.getContext("2d");
const music = $("#music"), toggle = $("#toggle");
const rand = (a, b) => a + Math.random() * (b - a);
const F = 500;
let W, H;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
resize();
addEventListener("resize", resize);

// each word is drawn once with its glow, then reused (smooth on phones)
function wordSprite(text, color) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const font = "bold 64px Georgia, 'Times New Roman', serif";
  g.font = font;
  c.width = g.measureText(text).width + 80; c.height = 140;
  g.font = font; g.textBaseline = "middle";
  g.shadowColor = "#ff2e93"; g.shadowBlur = 28; g.fillStyle = color;
  g.fillText(text, 40, 70); g.fillText(text, 40, 70);
  return { img: c, k: 0.34 };
}

// photos keep their full shape, nothing is cropped
function photoSprite(n) {
  const sprite = { img: document.createElement("canvas"), k: 0.52, photo: true, n };
  function paint(photo) {
    const c = sprite.img, g = c.getContext("2d");
    const r = 400 / Math.max(photo ? photo.width : 3, photo ? photo.height : 4);
    const w = (photo ? photo.width : 3) * r, h = (photo ? photo.height : 4) * r;
    c.width = w + 80; c.height = h + 80;
    g.shadowColor = "#ff2e93"; g.shadowBlur = 36; g.fillStyle = "#ffd9ea";
    g.fillRect(32, 32, w + 16, h + 16);
    g.shadowBlur = 0;
    if (photo) g.drawImage(photo, 40, 40, w, h);
    else {
      g.fillStyle = "#8a1650"; g.font = "bold 44px Georgia"; g.textAlign = "center";
      g.fillText("v" + n + ".jpeg 💗", c.width / 2, c.height / 2);
    }
  }
  paint();
  const photo = new Image();
  photo.onload = () => { paint(photo); sprite.loaded = true; };
  photo.src = "v" + n + ".jpeg";
  return sprite;
}

const words = WORDS.flatMap(t => [wordSprite(t, "#fff"), wordSprite(t, "#ff6db3")]);
const photos = Array.from({ length: 9 }, (_, i) => photoSprite(i + 1));
const hearts = ["💖", "💞", "✨"].map(t => wordSprite(t, "#fff"));

// round cloud, so it looks full from every side
const place = sprite => {
  const r = Math.sqrt(Math.random()) * Math.max(W, 620), a = rand(0, Math.PI * 2);
  return { sprite, x: r * Math.cos(a), y: rand(-1.3, 1.3) * H, z: 250 + r * Math.sin(a), v: rand(45, 100) };
};
const items = [
  ...Array.from({ length: 90 }, (_, i) => place(words[i % words.length])),
  ...Array.from({ length: 18 }, (_, i) => place(photos[i % 9])),
  ...Array.from({ length: 30 }, (_, i) => place(hearts[i % 3]))
];

// one copy of each photo joins the memory ring
items.filter(p => p.sprite.photo).slice(0, 9).forEach((p, i) => p.slot = i);
let began = 0, ring = 0, startX = 0, startY = 0;

// swipe or drag to turn a full 360 degrees; it also turns by itself
let yaw = 0, spin = 0.25, lastX = null, last = 0;
canvas.onpointerdown = e => { lastX = startX = e.clientX; startY = e.clientY; spin = 0; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  if (lastX === null) return;
  const move = (e.clientX - lastX) * 0.008;
  yaw += move;
  spin = Math.max(-4, Math.min(4, move * 30));
  lastX = e.clientX;
};
canvas.onpointercancel = () => lastX = null;
canvas.onpointerup = e => {
  lastX = null;
  if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) return;   // that was a swipe
  const hit = [...items].reverse().find(p => p.box && p.sprite.loaded &&
    Math.abs(e.clientX - p.box.x) < p.box.w && Math.abs(e.clientY - p.box.y) < p.box.h);
  if (!hit) return;
  $("#viewer img").src = "v" + hit.sprite.n + ".jpeg";
  $("#viewer p").textContent = CAPTIONS[hit.sprite.n - 1];
  $("#viewer").hidden = false;
};
$("#viewer").onclick = () => $("#viewer").hidden = true;

// words and photos move exactly the same way
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (lastX === null) {
    yaw += spin * dt;
    spin += ((spin < 0 ? -0.25 : 0.25) - spin) * dt * 1.5;   // eases back to a gentle turn
  }
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  began = began || now;
  const t = (now - began) / 1000;
  ring += ((t % 24 > 14 ? 1 : 0) - ring) * dt * 2.2;
  $("#title").classList.toggle("show", ring > 0.5);
  const burst = 1 - Math.pow(1 - Math.min(t / 2.2, 1), 3);
  const R = Math.min(W, 700) * 0.6;

  items.forEach(p => {
    p.y += p.v * dt;                       // top to bottom
    if (p.y > H * 1.3) p.y -= H * 2.6;
    const dz = p.z - 250;
    p.sx = (p.x * cos - dz * sin) * burst;
    p.depth = p.x * sin + dz * cos + 250;
    p.sy = p.y * burst;
    p.m = p.slot === undefined ? 0 : ring;
    if (p.slot !== undefined) {
      const a = p.slot / 9 * Math.PI * 2 + yaw;
      p.sx += (R * Math.sin(a) - p.sx) * p.m;
      p.sy += (R * 0.22 * Math.cos(a) - p.sy) * p.m;
      p.depth += (250 - R * Math.cos(a) - p.depth) * p.m;
      p.face = Math.abs(Math.cos(a));
    }
  });
  items.sort((a, b) => b.depth - a.depth);

  items.forEach(p => {
    p.box = null;
    if (F + p.depth < 150) return;
    const s = F / (F + p.depth), img = p.sprite.img;
    const size = (p.sprite.photo ? Math.min(s, 1.5) : s) * p.sprite.k * (1 - 0.45 * p.m);
    const x = W / 2 + p.sx * s, y = H / 2 + p.sy * s, w = img.width * size, h = img.height * size;
    let wide = 0.75 + 0.25 * Math.abs(cos);
    wide += (0.5 + 0.5 * (p.face || 0) - wide) * p.m;
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, Math.min(1, s * 1.2)) * (p.slot === undefined ? 1 - 0.65 * ring : 1);
    ctx.translate(x, y);
    ctx.transform(wide, sin * cos * 0.35 * (1 - p.m), 0, 1, 0, 0);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    if (p.sprite.photo) p.box = { x, y, w: w * wide / 2, h: h / 2 };
  });
  requestAnimationFrame(frame);
}

const label = () => toggle.textContent = music.paused ? "🔇 Music OFF" : "🎵 Music ON";
music.onplay = music.onpause = label;
const play = () => music.play().catch(label);
$("#start").onclick = () => {
  $("#start").hidden = true;
  const count = $("#count");
  count.hidden = false;
  let n = 3;
  (function tick() {
    if (!n) {
      count.hidden = true;
      $("#hint").hidden = false;
      requestAnimationFrame(frame);
      return;
    }
    count.textContent = n--;
    count.animate([{ opacity: 0, transform: "scale(2)" }, { opacity: 1, transform: "scale(1)" }], 500);
    setTimeout(tick, 800);
  })();
  toggle.hidden = false;
  label();
  play();
};
toggle.onclick = () => music.paused ? play() : music.pause();
