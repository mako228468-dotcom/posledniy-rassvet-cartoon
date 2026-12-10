// Движок мультика «Последний рассвет» — canvas-анимация, 16:9, 1280x720
const cvs = document.getElementById("stage");
const ctx = cvs.getContext("2d");
const W = 1280, H = 720, GROUND = 560;

let playing = true;
// можно открыть с ?t=90, чтобы начать с 90-й секунды
let tGlobal = Math.min(TOTAL_SECONDS - 0.5,
  Math.max(0, parseFloat(new URLSearchParams(location.search).get("t")) || 0));
let lastTs = null;

const SKIES = {
  night:   { top: "#0b1026", bot: "#1c2a4a", sun: null,            stars: true  },
  dawn:    { top: "#2a2350", bot: "#c96a4a", sun: [880, 520],       stars: false },
  day:     { top: "#6fb7e8", bot: "#cfe9f7", sun: [1100, 120],      stars: false },
  dusk:    { top: "#3a2350", bot: "#d98a4a", sun: [200, 540],       stars: false },
  lab:     { top: "#101418", bot: "#232c33", sun: null,            stars: false },
  dawn2:   { top: "#4a2a50", bot: "#e08a5a", sun: [640, 545],       stars: false },
  sunrise: { top: "#5a7ec9", bot: "#ffd9a0", sun: [640, 480],       stars: false },
};

const PERSON_STYLES = {
  max:    { jacket: "#2b5fc9", pants: "#222a3a", skin: "#f0c8a0", hair: "#3a2a1a" },
  alina:  { jacket: "#c92b3a", pants: "#2a2030", skin: "#f5d0b0", hair: "#6a3a1a", pony: true },
  boris:  { jacket: "#777",   pants: "#3a3a3a", skin: "#e8c0a0", hair: "#999", beard: true },
  zombie1:{ zombie: true },
  raider: { jacket: "#2a2a2a", pants: "#1a1a1a", skin: "#c8a080", hair: "#111", hood: true },
};

function lerp(a, b, k) { return a + (b - a) * k; }

// ---------- фоны ----------
function drawSky(sky) {
  const s = SKIES[sky] || SKIES.day;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, s.top); g.addColorStop(1, s.bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (s.stars) {
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 80; i++) {
      const x = (i * 173) % W, y = (i * 97) % 380;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  if (s.sun) {
    const [sx, sy] = s.sun;
    const rg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 140);
    rg.addColorStop(0, "rgba(255,220,150,.95)");
    rg.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(sx, sy, 140, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffe9c0";
    ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 7); ctx.fill();
  }
}

function drawCityscape(color, baseY, seed, camX = 0) {
  ctx.fillStyle = color;
  for (let i = 0; i < 14; i++) {
    const bw = 90 + ((i * 37 + seed) % 80);
    const bh = 120 + ((i * 61 + seed) % 220);
    const x = ((i * 150 + seed * 13 - camX * 0.3) % (W + 200)) - 100;
    ctx.fillRect(x, baseY - bh, bw, bh);
    // окна
    ctx.fillStyle = "rgba(255,230,150,.25)";
    for (let wy = baseY - bh + 14; wy < baseY - 16; wy += 26)
      for (let wx = x + 10; wx < x + bw - 12; wx += 22)
        if ((wx + wy + seed) % 3) ctx.fillRect(wx, wy, 10, 12);
    ctx.fillStyle = color;
  }
}

function drawGround(color) {
  ctx.fillStyle = color; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "rgba(0,0,0,.25)";
  for (let i = 0; i < 30; i++) ctx.fillRect((i * 211) % W, GROUND + 20 + (i * 53) % 120, 46, 4);
}

function drawBackground(place, sky, t) {
  drawSky(sky);
  if (place === "tv") {
    // комната с телевизором
    ctx.fillStyle = "#1a1512"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#2a2018"; ctx.fillRect(0, GROUND, W, H - GROUND);
    // телевизор
    ctx.fillStyle = "#0a0a0a"; ctx.fillRect(390, 120, 500, 330);
    ctx.fillStyle = "#20303c"; ctx.fillRect(400, 130, 480, 310);
    // помехи
    ctx.fillStyle = "rgba(255,255,255,.12)";
    for (let i = 0; i < 40; i++) ctx.fillRect(400 + (i * 67 + t * 900) % 480, 130 + (i * 41) % 310, 30, 2);
    ctx.fillStyle = "#d33"; ctx.font = "bold 30px Arial"; ctx.textAlign = "center";
    ctx.fillText("ВНИМАНИЕ! ЧРЕЗВЫЧАЙНОЕ СООБЩЕНИЕ", 640, 300);
    ctx.font = "20px Arial"; ctx.fillStyle = "#eee";
    ctx.fillText("ПАНИКА В ГОРОДЕ • ВИРУС ЧЕРЕЗ УКУС", 640, 345);
    return;
  }
  if (place === "street") {
    drawCityscape("#3a3f55", GROUND, 7);
    drawGround("#2e2a26");
    // магазин с толпой
    ctx.fillStyle = "#4a4038"; ctx.fillRect(880, 380, 280, 180);
    ctx.fillStyle = "#e0c060"; ctx.fillRect(920, 420, 90, 140);
    return;
  }
  if (place === "store") {
    ctx.fillStyle = "#241f1c"; ctx.fillRect(0, 0, W, GROUND);
    ctx.fillStyle = "#322a24"; ctx.fillRect(0, GROUND, W, H - GROUND);
    // полки
    for (let s = 0; s < 3; s++) {
      const y = 180 + s * 110;
      ctx.fillStyle = "#4a3a28"; ctx.fillRect(60, y, 1160, 14);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = ["#a55", "#5a5", "#57a", "#aa5"][ (i + s) % 4 ];
        ctx.fillRect(75 + i * 44, y - 34, 26, 34);
      }
    }
    return;
  }
  if (place === "city") {
    drawCityscape("#33384d", GROUND + 4, 3, t * 14);
    drawCityscape("#222636", GROUND + 4, 11, t * 30);
    drawGround("#26221e");
    return;
  }
  if (place === "roof") {
    drawCityscape("#232838", GROUND + 4, 5);
    ctx.fillStyle = "#2c2c30"; ctx.fillRect(0, GROUND - 10, W, 24);
    drawGround("#1e1e22");
    // водонапорная башня
    ctx.fillStyle = "#3c3c42"; ctx.fillRect(950, 300, 14, GROUND - 300);
    ctx.fillRect(1040, 300, 14, GROUND - 300);
    ctx.beginPath(); ctx.ellipse(1000, 290, 90, 50, 0, 0, 7); ctx.fill();
    return;
  }
  if (place === "lab") {
    ctx.fillStyle = "#1a2026"; ctx.fillRect(0, 0, W, GROUND);
    ctx.fillStyle = "#222a31"; ctx.fillRect(0, GROUND, W, H - GROUND);
    // трубы и пульс ламп
    ctx.fillStyle = "#2e3a42";
    ctx.fillRect(100, 60, 1080, 16); ctx.fillRect(200, 76, 16, 200);
    ctx.fillStyle = (Math.floor(t * 2) % 2) ? "#c33" : "#5a1a1a";
    ctx.beginPath(); ctx.arc(640, 120, 12, 0, 7); ctx.fill();
    // колбы
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "#3ec98a";
      ctx.fillRect(900 + i * 60, 320, 30, 90);
      ctx.fillStyle = "rgba(120,255,190,.25)";
      ctx.fillRect(895 + i * 60, 300, 40, 120);
    }
    return;
  }
  if (place === "radio") {
    drawCityscape("#33384d", GROUND + 4, 9);
    // радиоузел
    ctx.fillStyle = "#444"; ctx.fillRect(560, 330, 160, 230);
    ctx.fillStyle = "#5a5"; ctx.fillRect(600, 380, 80, 40);
    ctx.strokeStyle = "#888"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(700, 330); ctx.lineTo(830, 160); ctx.stroke();
    // радиоволны
    ctx.strokeStyle = `rgba(120,255,140,${0.4 + 0.3 * Math.sin(t * 4)})`;
    for (let r = 20; r <= 60; r += 20) {
      ctx.beginPath(); ctx.arc(830, 160, r, -0.9, 0.9); ctx.stroke();
    }
    drawGround("#26221e");
    return;
  }
  if (place === "cemetery") {
    drawCityscape("rgba(70,80,110,.55)", GROUND, 13);
    drawGround("#3a4432");
    // могильный камень Бориса
    ctx.fillStyle = "#8a8f98";
    ctx.beginPath();
    ctx.moveTo(660, GROUND); ctx.lineTo(660, GROUND - 130);
    ctx.arc(700, GROUND - 130, 40, Math.PI, 0);
    ctx.lineTo(740, GROUND); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#333"; ctx.font = "bold 22px Arial"; ctx.textAlign = "center";
    ctx.fillText("БОРИС", 700, GROUND - 90);
    ctx.font = "14px Arial";
    ctx.fillText("герой последнего рассвета", 700, GROUND - 60);
    // цветы
    ctx.fillStyle = "#d05a6a";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(660 + i * 20, GROUND - 4, 6, 0, 7); ctx.fill(); }
    return;
  }
  drawGround("#333");
}

// ---------- персонажи ----------
function drawPerson(style, x, t, opts = {}) {
  const walking = opts.speed > 0.01;
  const f = walking ? Math.sin(t * (opts.running ? 13 : 8)) : 0;
  const dir = opts.dir || 1;
  const y = GROUND;
  const bob = walking ? Math.abs(Math.sin(t * (opts.running ? 13 : 8))) * 4 : Math.sin(t * 2) * 1.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  const s = style;
  const skin = s.zombie ? "#7a9a5a" : s.skin;
  const jacket = s.zombie ? "#4a5a3a" : s.jacket;

  // ноги
  ctx.strokeStyle = s.zombie ? "#3a4a2e" : s.pants;
  ctx.lineWidth = 11; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -110); ctx.lineTo(f * 22, 0);
  ctx.moveTo(0, -110); ctx.lineTo(-f * 22, 0);
  ctx.stroke();

  // тело
  ctx.fillStyle = jacket;
  ctx.fillRect(-20, -190 + bob, 40, 84);

  // руки (зомби — вперёд)
  ctx.strokeStyle = jacket; ctx.lineWidth = 10;
  ctx.beginPath();
  if (s.zombie) {
    ctx.moveTo(0, -175 + bob); ctx.lineTo(38, -160 + bob + Math.sin(t * 3) * 4);
    ctx.moveTo(0, -170 + bob); ctx.lineTo(34, -145 + bob + Math.cos(t * 3) * 4);
  } else {
    ctx.moveTo(0, -178 + bob); ctx.lineTo(f * 18, -120);
    ctx.moveTo(0, -178 + bob); ctx.lineTo(-f * 18, -120);
  }
  ctx.stroke();

  // голова
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -215 + bob, 24, 0, 7); ctx.fill();
  if (!s.zombie) {
    ctx.fillStyle = s.hair;
    ctx.beginPath(); ctx.arc(0, -222 + bob, 24, Math.PI, 0); ctx.fill();
    if (s.pony) { ctx.fillRect(-30, -224 + bob, 12, 50); }
    if (s.beard) { ctx.fillStyle = s.hair; ctx.fillRect(-16, -206 + bob, 32, 18); }
    if (s.hood) { ctx.fillStyle = s.jacket; ctx.beginPath(); ctx.arc(0, -218 + bob, 27, Math.PI * 0.9, Math.PI * 2.1); ctx.fill(); }
    // глаза
    ctx.fillStyle = "#222";
    ctx.beginPath(); ctx.arc(8, -216 + bob, 2.6, 0, 7); ctx.arc(18, -216 + bob, 2.6, 0, 7); ctx.fill();
  } else {
    // зомби-глаза
    ctx.fillStyle = "#e03030";
    ctx.beginPath(); ctx.arc(8, -216 + bob, 3.6, 0, 7); ctx.arc(18, -216 + bob, 3.6, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawHorde(x, t, count = 8) {
  for (let i = 0; i < count; i++) {
    drawPerson(PERSON_STYLES.zombie1, x + (i % 4) * 46 - 60 + Math.sin(t + i) * 8,
      t + i * 0.7, { speed: 1, dir: -1 });
  }
}

// ---------- сцены ----------
function sceneAt(tGlobal) {
  let acc = 0;
  for (const sc of STORY.scenes) {
    if (tGlobal < acc + sc.dur) return { sc, t: tGlobal - acc, index: STORY.scenes.indexOf(sc) };
    acc += sc.dur;
  }
  const last = STORY.scenes.length - 1;
  return { sc: STORY.scenes[last], t: STORY.scenes[last].dur, index: last };
}

function drawScene(tGlobal) {
  const { sc, t } = sceneAt(tGlobal);
  drawBackground(sc.place, sc.sky, t);

  // персонажи: стартовая позиция -> цель
  const chars = sc.chars.map(c => {
    let x = c.x * W, dir = c.face === "left" ? -1 : 1;
    let speed = 0, running = false;
    if (c.walkTo != null) {
      const to = c.walkTo * W, k = Math.min(1, t / (sc.dur * 0.35));
      x = lerp(c.x * W, to, k);
      speed = Math.abs(to - c.x * W) > 1 ? 1 : 0;
      if (to < c.x * W) dir = -1;
    } else if (c.runTo != null) {
      const to = c.runTo * W, k = Math.min(1, t / (sc.dur * 0.4));
      x = lerp(c.x * W, to, k);
      speed = 1; running = true;
      if (to < c.x * W) dir = -1;
    } else if (c.chase) {
      x = c.x * W + Math.min(1, t / sc.dur) * W * 0.28;
      speed = 1; running = true; dir = -1;
    }
    return { ...c, px: x, dir, speed, running };
  });

  // орда отдельно
  const horde = chars.find(c => c.id === "horde");
  const regular = chars.filter(c => c.id !== "horde");

  // сначала дальние (по x), потом ближние — простая "глубина"
  regular.sort((a, b) => a.px - b.px).forEach(c => {
    drawPerson(PERSON_STYLES[c.id] || PERSON_STYLES.max, c.px, t + c.px * 0.01,
      { dir: c.dir, speed: c.speed, running: c.running });
  });
  if (horde) drawHorde(horde.px * W > W ? W - 80 : horde.x * W, t, 9);
}

// ---------- субтитры ----------
const SPEAKER_COLORS = {
  "Макс": "#6ea8ff", "Макс (голос за кадром)": "#6ea8ff", "Макс (шёпотом)": "#6ea8ff",
  "Алина": "#ff7a8a", "Алина (голос за кадром)": "#ff7a8a", "Алина (шёпотом)": "#ff7a8a",
  "Борис": "#d9d9d9",
  "Диктор (по ТВ)": "#ffd76e", "Радио": "#ffd76e", "Голос из эфира": "#ffd76e",
  "Запись учёного": "#7dffc9", "Разбойник": "#ff9a5a", "Прохожий": "#c9b8a0",
};

function drawSubtitles(tGlobal) {
  const { sc, t } = sceneAt(tGlobal);
  let current = null;
  for (const ln of sc.lines) if (t >= ln.t) current = ln;
  if (!current) return;

  // фон плашки
  ctx.fillStyle = "rgba(0,0,0,.72)";
  ctx.fillRect(120, H - 130, W - 240, 100);
  ctx.strokeStyle = "rgba(255,255,255,.15)";
  ctx.strokeRect(120, H - 130, W - 240, 100);

  ctx.textAlign = "left";
  if (current.who) {
    ctx.fillStyle = SPEAKER_COLORS[current.who] || "#fff";
    ctx.font = "bold 22px Arial";
    ctx.fillText(current.who, 145, H - 98);
  }
  ctx.fillStyle = "#f2f2f2";
  ctx.font = "24px Arial";
  // перенос длинных строк
  const words = current.text.split(" ");
  let line = "", yy = H - 62;
  for (const w of words) {
    if (ctx.measureText(line + w).width > W - 320) {
      ctx.fillText(line, 145, yy); yy += 30; line = "";
    }
    line += w + " ";
  }
  ctx.fillText(line.trim(), 145, yy);
}

// ---------- заголовки и затемнения ----------
function drawTitles(tGlobal) {
  const { sc, t, index } = sceneAt(tGlobal);

  // затемнение на стыках сцен (1.2 с)
  const fadeIn = Math.min(1, t / 1.2);
  const fadeOut = Math.min(1, (sc.dur - t) / 1.2);
  const a = 1 - Math.min(fadeIn, fadeOut);
  if (a > 0.01) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); }

  // название сцены в первые 3 секунды
  if (t < 3 && index > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (3 - t)) * 0.9})`;
    ctx.font = "italic 26px Arial"; ctx.textAlign = "center";
    ctx.fillText(sc.title, W / 2, 90);
  }

  // титр фильма в начале
  if (index === 0) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,80,80,.9)";
    ctx.font = "bold 64px Arial";
    ctx.fillText(STORY.title, W / 2, 520);
  }

  // финальный титр
  if (index === STORY.scenes.length - 1 && t > sc.dur - 6) {
    ctx.fillStyle = `rgba(0,0,0,${(6 - (sc.dur - t)) / 6 * 0.8})`;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffd9a0"; ctx.font = "bold 60px Arial"; ctx.textAlign = "center";
    ctx.fillText("КОНЕЦ", W / 2, H / 2);
  }
}

// ---------- главный цикл ----------
function fmt(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function render(ts) {
  if (lastTs == null) lastTs = ts;
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  if (playing) tGlobal += dt;
  if (tGlobal >= TOTAL_SECONDS) { tGlobal = TOTAL_SECONDS; playing = false; btnPlay.textContent = "Смотреть снова"; }

  ctx.clearRect(0, 0, W, H);
  drawScene(tGlobal);
  drawSubtitles(tGlobal);
  drawTitles(tGlobal);

  document.getElementById("progressFill").style.width = (tGlobal / TOTAL_SECONDS * 100) + "%";
  document.getElementById("timeLabel").textContent = `${fmt(tGlobal)} / ${fmt(TOTAL_SECONDS)}`;
  document.getElementById("sceneTitle").textContent =
    playing || tGlobal < TOTAL_SECONDS ? sceneAt(tGlobal).sc.title + " • «Последний рассвет»" : "Мультик завершён. Спасибо за просмотр!";

  requestAnimationFrame(render);
}

// ---------- управление ----------
const btnPlay = document.getElementById("btnPlay");
btnPlay.onclick = () => {
  if (tGlobal >= TOTAL_SECONDS) { tGlobal = 0; }
  playing = !playing;
  btnPlay.textContent = playing ? "Пауза" : "Играть";
};
document.getElementById("btnSkip").onclick = () => {
  const { sc, index } = sceneAt(tGlobal);
  let acc = 0;
  for (let i = 0; i <= index; i++) acc += STORY.scenes[i].dur;
  tGlobal = Math.min(acc, TOTAL_SECONDS - 0.1);
};
document.getElementById("btnRestart").onclick = () => { tGlobal = 0; playing = true; btnPlay.textContent = "Пауза"; };
document.getElementById("progressBar").onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  tGlobal = TOTAL_SECONDS * (e.clientX - r.left) / r.width;
};

requestAnimationFrame(render);
