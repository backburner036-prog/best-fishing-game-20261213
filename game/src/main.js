// Jala Senja — 36 Species, 8 Archipelago Spots, One Legendary Baruna.
// A complete archipelago fishing game: cast, hook timing, a reel-tension
// minigame, shop economy, species album, daily market, a named rival, and
// the Dusk Tide — a short senja window where rare fish rise and prices double.

import { SPECIES, SPOTS, GEAR, QUESTS, PHASES, WEATHERS, RIVALS, RARITY_COLOR, PULL_LABEL, speciesById, gearById, spotPool } from './data.js';
import { rr, text, shadowText, panel, batikClouds, drawBoat, drawFish, drawGunungan, drawIslands, drawWaves, drawSplash } from './art.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const W = 1280;
const H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const AUTOTEST = params.get('autotest') === '1';

// ---------- deterministic RNG (mulberry32) ----------
let rngState = 123456789;
function seedRng(seed) { rngState = seed >>> 0 || 1; }
function rnd() {
  rngState |= 0; rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- game state ----------
const SAVE_KEY = 'jala-senja-save-v1';
function freshState() {
  return {
    screen: 'play', // play | shop | map | album | log
    coins: 120, day: 1, phaseIdx: 0, phaseT: 0, weatherIdx: 0,
    spotIdx: 0, spotsFished: [0],
    owned: ['rod-bamboo', 'bait-rice', 'boat-canoe'],
    equipped: { Rod: 'rod-bamboo', Bait: 'bait-rice', Boat: 'boat-canoe', Accessory: null },
    basket: [], // {speciesId, kg, value}
    log: [], // today's entries {label, value}
    soldToday: 0, dayWorthBest: 0,
    album: {}, // speciesId -> {count, recordKg}
    counters: {
      caught: 0, rareCaught: 0, epicCaught: 0, legendCaught: 0, barunaCaught: 0,
      duskCaught: 0, nightCaught: 0, stormCaught: 0, rivalWins: 0, heaviestKg: 0,
    },
    questsDone: [], market: null, rivalName: RIVALS[0], rivalTarget: 400,
    pastDays: [],
    // fishing sub-state
    mode: 'idle', // idle | charging | casting | waiting | bite | reeling | caught | snapped
    charge: 0, chargeDir: 1, aimX: 700,
    bobber: null, castT: 0, biteTimer: 0, biteWindow: 0,
    fish: null, // {species, kg, value}
    tension: 30, progress: 0, reelT: 0,
    message: 'Hold SPACE to charge your cast, release to throw.',
    popup: null, popupT: 0, holding: false, mouseDown: false,
    time: 0, ambientT: 6,
  };
}
let S = freshState();

const phase = () => PHASES[S.phaseIdx];
const weather = () => WEATHERS[S.weatherIdx];
const spot = () => SPOTS[S.spotIdx];
const isDusk = () => phase().id === 'dusk';
const rod = () => gearById[S.equipped.Rod];
const bait = () => gearById[S.equipped.Bait];
const boatTier = () => gearById[S.equipped.Boat].tier;
const accessory = () => (S.equipped.Accessory ? gearById[S.equipped.Accessory] : null);
const basketValue = () => S.basket.reduce((a, b) => a + b.value, 0);
const dayWorth = () => S.soldToday + basketValue();
const speciesSeen = () => Object.keys(S.album).length;

function rollMarket() {
  S.market = {};
  for (const r of ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']) {
    S.market[r] = Math.round((0.8 + rnd() * 0.55) * 100) / 100;
  }
  S.rivalName = pick(RIVALS);
  S.rivalTarget = 350 + Math.floor(rnd() * 700) + S.day * 40;
}

function save() {
  if (SHOT || AUTOTEST) return;
  try {
    const { screen, mode, fish, bobber, popup, holding, mouseDown, ...keep } = S;
    localStorage.setItem(SAVE_KEY, JSON.stringify(keep));
  } catch { /* private mode: play without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    S = { ...freshState(), ...data, screen: 'play', mode: 'idle', fish: null, bobber: null };
    return true;
  } catch { return false; }
}

// ---------- quests ----------
function metricValue(metric) {
  if (metric === 'speciesSeen') return speciesSeen();
  if (metric === 'spotsFished') return S.spotsFished.length;
  if (metric === 'gearOwned') return S.owned.length;
  if (metric === 'bestDayWorth') return Math.max(S.dayWorthBest, dayWorth());
  return S.counters[metric] || 0;
}
function checkQuests() {
  for (const q of QUESTS) {
    if (S.questsDone.includes(q.id)) continue;
    if (metricValue(q.metric) >= q.target) {
      S.questsDone.push(q.id);
      S.coins += q.reward;
      showPopup(`MEDAL: ${q.name}  +${q.reward} coins`, '#ffc94d');
      sfx.quest();
    }
  }
}
function showPopup(msg, color = '#ffe9b0') {
  S.popup = { msg, color };
  S.popupT = 3.2;
}

// ---------- fishing logic ----------
function chooseSpecies() {
  const pool = spotPool(spot());
  const rareBoost = (isDusk() ? 0.16 : 0) + bait().rare + weather().rare + (phase().id === 'night' ? 0.04 : 0);
  const weights = { Common: 100, Uncommon: 52, Rare: 22 + rareBoost * 160, Epic: 7 + rareBoost * 90, Legendary: 0 };
  if (isDusk()) weights.Legendary = 2.2 + rareBoost * 22;
  if (weather().id === 'storm') weights.Legendary = Math.max(weights.Legendary, 1.4);
  let total = 0;
  const table = pool.map((sp) => {
    let w = weights[sp.rarity];
    if (sp.id === 'baruna' && !isDusk()) w = 0;
    if (sp.rarity === 'Legendary' && !isDusk() && weather().id !== 'storm') w = 0;
    total += w;
    return [sp, w];
  });
  let roll = rnd() * total;
  for (const [sp, w] of table) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return pool[0];
}

function fishValue(sp, kg) {
  const sizeFactor = 0.55 + 0.95 * (kg / sp.maxKg);
  const market = S.market ? S.market[sp.rarity] : 1;
  const duskMult = isDusk() ? 2 : 1;
  const amulet = accessory() && accessory().priceBonus ? 1 + accessory().priceBonus : 1;
  return Math.max(1, Math.round(sp.baseCoins * sizeFactor * market * duskMult * amulet));
}

function startCharge() {
  if (S.mode !== 'idle') return;
  S.mode = 'charging';
  S.charge = 0;
  S.chargeDir = 1;
}
function releaseCast(power = null) {
  if (S.mode !== 'charging' && power === null) return;
  const p = power === null ? S.charge : power;
  S.mode = 'casting';
  S.castT = 0;
  const targetX = 470 + p * 330;
  S.bobber = { x: 430, y: 330, tx: targetX, ty: 452 + rnd() * 60, sx: 430, sy: 330 };
  S.message = 'The lure arcs over the water…';
  sfx.cast();
}
function landCast() {
  S.mode = 'waiting';
  const nightBonus = phase().id === 'night' && accessory() && accessory().night ? accessory().night : 0;
  const attract = bait().attract * weather().bite * (1 + nightBonus) * (isDusk() ? 1.25 : 1);
  S.biteTimer = (2.2 + rnd() * 3.6) / attract;
  S.message = `Waiting at ${spot().name}… watch for the bite!`;
  sfx.splash();
}
function startBite() {
  S.mode = 'bite';
  const sp = chooseSpecies();
  const kg = Math.round((sp.minKg + Math.pow(rnd(), 1.6) * (sp.maxKg - sp.minKg)) * 10) / 10;
  S.fish = { species: sp, kg, value: fishValue(sp, kg) };
  S.biteWindow = 0.95 + (accessory() ? accessory().hook || 0 : 0);
  S.message = 'BITE! Press SPACE to hook!';
  sfx.bite();
}
function hookFish() {
  if (S.mode !== 'bite') return false;
  S.mode = 'reeling';
  S.tension = 34;
  S.progress = 14;
  S.reelT = 0;
  S.message = `${S.fish.species.enName} hooked — ${PULL_LABEL[S.fish.species.pattern]}. Hold SPACE, stay in the green!`;
  sfx.hook();
  return true;
}
function missBite() {
  S.mode = 'idle';
  S.fish = null;
  S.bobber = null;
  S.message = 'Too slow — it stole the bait. Cast again.';
  sfx.escape();
}
function pullForce(pattern, t) {
  switch (pattern) {
    case 'steady': return 0.55 + 0.2 * Math.sin(t * 2.1);
    case 'dart': return Math.max(0, Math.sin(t * 5.2)) * 1.15;
    case 'burst': return (Math.sin(t * 1.7) > 0.45 ? 1.5 : 0.25);
    case 'surge': return 0.7 + 0.65 * Math.sin(t * 1.1);
    case 'deep': return 0.85 + 0.3 * Math.sin(t * 0.8);
    case 'spiral': return 0.6 + 0.7 * Math.abs(Math.sin(t * 2.8));
    case 'legendary': return 0.9 + (Math.sin(t * 1.3) > 0.2 ? 0.9 : 0) + 0.4 * Math.sin(t * 4.4);
    default: return 0.6;
  }
}
const greenZone = () => [35, 75 + (rod().forgive || 0)];
function reelTick(dt, holding) {
  const sp = S.fish.species;
  S.reelT += dt;
  const pull = pullForce(sp.pattern, S.reelT) * sp.strength;
  const [gLo, gHi] = greenZone();
  if (holding) {
    const inGreen = S.tension >= gLo && S.tension <= gHi;
    S.progress += dt * 8.5 * rod().power * (inGreen ? 1.55 : 0.75);
    S.tension += dt * (24 - (rod().forgive || 0) * 0.35 + pull * 13);
  } else {
    S.tension -= dt * 42;
    S.progress -= dt * (1.6 + pull * 2.4);
  }
  S.tension = clamp(S.tension, 0, 112);
  if (S.tension >= 100) {
    S.mode = 'idle';
    S.message = `SNAP! The line broke — the ${sp.enName} is gone. Ease off in the red!`;
    showPopup('LINE SNAPPED!', '#ff8a7a');
    S.fish = null; S.bobber = null;
    sfx.snap();
    return 'snapped';
  }
  if (S.progress <= 0) {
    S.mode = 'idle';
    S.message = `It shook the hook free. Keep reeling in the green zone.`;
    S.fish = null; S.bobber = null;
    sfx.escape();
    return 'escaped';
  }
  if (S.progress >= 100) {
    landFish();
    return 'caught';
  }
  return 'reeling';
}
function landFish() {
  const { species: sp, kg, value } = S.fish;
  S.basket.push({ speciesId: sp.id, kg, value });
  S.log.unshift({ label: `${sp.idName} · ${kg.toFixed(1)} kg`, value });
  S.log = S.log.slice(0, 9);
  const rec = S.album[sp.id] || { count: 0, recordKg: 0 };
  const isRecord = kg > rec.recordKg;
  rec.count += 1;
  rec.recordKg = Math.max(rec.recordKg, kg);
  S.album[sp.id] = rec;
  const c = S.counters;
  c.caught += 1;
  if (sp.rarity === 'Rare') c.rareCaught += 1;
  if (sp.rarity === 'Epic') c.epicCaught += 1;
  if (sp.rarity === 'Legendary') c.legendCaught += 1;
  if (sp.id === 'baruna') c.barunaCaught += 1;
  if (isDusk()) c.duskCaught += 1;
  if (phase().id === 'night') c.nightCaught += 1;
  if (weather().id === 'storm') c.stormCaught += 1;
  c.heaviestKg = Math.max(c.heaviestKg, kg);
  if (!S.spotsFished.includes(S.spotIdx)) S.spotsFished.push(S.spotIdx);
  S.mode = 'caught';
  S.popupT = 3.4;
  S.message = `CAUGHT! ${sp.idName} (${sp.enName}) — ${kg.toFixed(1)} kg, worth ${fmt(value)} coins${isDusk() ? ' (Dusk Tide x2!)' : ''}${isRecord ? ' — NEW RECORD!' : ''}`;
  showPopup(`${sp.rarity.toUpperCase()} · ${sp.idName} ${kg.toFixed(1)} kg · ${fmt(value)} coins`, RARITY_COLOR[sp.rarity]);
  sfx.catchFish(sp.rarity);
  checkQuests();
  save();
}
function sellBasket() {
  if (!S.basket.length) return 0;
  const total = basketValue();
  S.coins += total;
  S.soldToday += total;
  S.basket = [];
  S.message = `Sold the whole basket for ${fmt(total)} coins.`;
  showPopup(`+${fmt(total)} coins`, '#ffe9b0');
  sfx.coin();
  checkQuests();
  save();
  return total;
}
function buyOrEquip(item) {
  if (S.owned.includes(item.id)) {
    S.equipped[item.kind] = item.id;
    S.message = `Equipped ${item.name}.`;
    sfx.buy();
  } else if (S.coins >= item.price) {
    S.coins -= item.price;
    S.owned.push(item.id);
    S.equipped[item.kind] = item.id;
    S.message = `Bought and equipped ${item.name}.`;
    showPopup(`NEW GEAR: ${item.name}`, '#7fd08a');
    sfx.buy();
    checkQuests();
  } else {
    S.message = `Not enough coins for ${item.name} (${fmt(item.price)}). Sell fish first!`;
    return false;
  }
  save();
  return true;
}
function travelTo(idx) {
  const target = SPOTS[idx];
  if (boatTier() < target.boat) {
    S.message = `${target.name} needs a better boat (tier ${target.boat + 1}). Buy one in the shop (B).`;
    return false;
  }
  S.spotIdx = idx;
  S.mode = 'idle';
  S.fish = null; S.bobber = null;
  if (!S.spotsFished.includes(idx)) S.spotsFished.push(idx);
  S.message = `Sailed to ${target.name}. ${target.note}`;
  sfx.travel();
  checkQuests();
  save();
  return true;
}

// ---------- clock: phases, weather, days, rival ----------
const PHASE_LEN = { dawn: 38, day: 46, dusk: 34, night: 38 };
function advanceClock(dt) {
  S.phaseT += dt;
  if (S.phaseT < PHASE_LEN[phase().id]) return;
  S.phaseT = 0;
  S.phaseIdx = (S.phaseIdx + 1) % PHASES.length;
  if (phase().id === 'dawn') endDay();
  if (rnd() < 0.55) S.weatherIdx = Math.floor(rnd() * WEATHERS.length);
  if (isDusk()) {
    showPopup('DUSK TIDE — rare fish rise, prices x2!', '#ffb35c');
    S.message = 'The Senja Meter hits the dusk band: DUSK TIDE! Rare fish, double prices.';
    sfx.dusk();
  } else {
    S.message = `${phase().name} settles over ${spot().name}. Weather: ${weather().name}.`;
  }
}
function endDay() {
  const worth = dayWorth();
  S.dayWorthBest = Math.max(S.dayWorthBest, worth);
  const beatRival = worth > S.rivalTarget;
  if (beatRival) S.counters.rivalWins += 1;
  S.pastDays.unshift({ day: S.day, worth, rival: S.rivalName, rivalTarget: S.rivalTarget, beatRival });
  S.pastDays = S.pastDays.slice(0, 6);
  // unsold fish are sold at dawn market so a new day starts clean
  if (S.basket.length) { S.coins += basketValue(); S.basket = []; }
  S.day += 1;
  S.soldToday = 0;
  S.log = [];
  rollMarket();
  showPopup(beatRival ? `Day ${S.day - 1}: you beat ${S.pastDays[0].rival}!` : `Day ${S.day} dawns. New market prices!`, '#ffe9b0');
  checkQuests();
  save();
}

// ---------- update ----------
function update(dt) {
  S.time += dt;
  if (S.popupT > 0) S.popupT -= dt;
  advanceClock(dt);
  S.ambientT -= dt;
  if (S.ambientT <= 0) {
    S.ambientT = 5 + rnd() * 6;
    sfx.ambient(Math.floor(rnd() * 6));
  }
  if (S.screen !== 'play') return;
  if (S.mode === 'charging') {
    S.charge += S.chargeDir * dt * 1.15;
    if (S.charge >= 1) { S.charge = 1; S.chargeDir = -1; }
    if (S.charge <= 0) { S.charge = 0; S.chargeDir = 1; }
  } else if (S.mode === 'casting') {
    S.castT += dt * 1.7;
    const b = S.bobber;
    const k = Math.min(1, S.castT);
    b.x = b.sx + (b.tx - b.sx) * k;
    b.y = b.sy + (b.ty - b.sy) * k - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landCast();
  } else if (S.mode === 'waiting') {
    S.biteTimer -= dt;
    if (S.biteTimer <= 0) startBite();
  } else if (S.mode === 'bite') {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) missBite();
  } else if (S.mode === 'reeling') {
    reelTick(dt, S.holding || S.mouseDown);
  } else if (S.mode === 'caught') {
    if (S.popupT <= 0) { S.mode = 'idle'; S.fish = null; S.bobber = null; }
  }
}

// ---------- shared HUD pieces ----------
let clickRegions = [];
function button(x, y, w, h, label, action, opts = {}) {
  const { fill = '#8c5a1f', color = '#fff3d6', size = 17 } = opts;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + size * 0.36, size, color, 'center', 800);
  clickRegions.push({ x, y, w, h, action });
}
function chip(x, y, label, value, color = '#ffe9b0') {
  rr(ctx, x, y, 132, 46, 10);
  ctx.fillStyle = 'rgba(14,20,42,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,92,0.6)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x + 12, y + 18, 11, '#cbb98f', 'left', 700, 'Verdana, sans-serif');
  text(ctx, value, x + 12, y + 39, 19, color, 'left', 800);
}
function senjaMeter(x, y, w) {
  // Sun track: dawn -> day -> DUSK TIDE band -> night, with the sun marker.
  const total = PHASES.reduce((a, p) => a + PHASE_LEN[p.id], 0);
  let elapsed = 0;
  for (let i = 0; i < S.phaseIdx; i++) elapsed += PHASE_LEN[PHASES[i].id];
  elapsed += S.phaseT;
  const frac = elapsed / total;
  panel(ctx, x, y, w, 58, 'rgba(14,20,42,0.82)');
  text(ctx, 'SENJA METER', x + 16, y + 21, 12, '#cbb98f', 'left', 800, 'Verdana, sans-serif');
  text(ctx, isDusk() ? 'DUSK TIDE x2!' : phase().name.toUpperCase(), x + w - 16, y + 21, 14, isDusk() ? '#ffb35c' : '#ffe9b0', 'right', 800);
  const tx = x + 16;
  const tw = w - 32;
  const ty = y + 38;
  const grad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  grad.addColorStop(0, '#e88a5a');
  grad.addColorStop(0.42, '#7ec8e8');
  grad.addColorStop(0.68, '#ff9a4d');
  grad.addColorStop(0.8, '#c94a6e');
  grad.addColorStop(1, '#1d2a52');
  rr(ctx, tx, ty - 6, tw, 12, 6);
  ctx.fillStyle = grad;
  ctx.fill();
  // dusk band marker
  const duskStart = (PHASE_LEN.dawn + PHASE_LEN.day) / total;
  const duskEnd = duskStart + PHASE_LEN.dusk / total;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2.4;
  rr(ctx, tx + duskStart * tw, ty - 9, (duskEnd - duskStart) * tw, 18, 7);
  ctx.stroke();
  // sun
  const sx = tx + frac * tw;
  const sy = ty - Math.sin(frac * Math.PI) * 4;
  ctx.beginPath();
  ctx.arc(sx, sy, isDusk() ? 11 : 8, 0, Math.PI * 2);
  ctx.fillStyle = isDusk() ? '#ffcf5c' : '#fff3c4';
  ctx.fill();
  ctx.strokeStyle = '#c97a1f';
  ctx.lineWidth = 2;
  ctx.stroke();
}
function footerControls() {
  ctx.fillStyle = 'rgba(10,14,32,0.9)';
  ctx.fillRect(0, H - 44, W, 44);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, H - 44, W, 2);
  text(ctx, 'SPACE hold/release cast · SPACE hook · hold SPACE reel · 1-8 spots · B shop · M map · A album · L log · S sell · mouse drag cast / hold reel', W / 2, H - 17, 16.5, '#f2e2b8', 'center', 700, 'Verdana, sans-serif');
}
function headerBar(title, sub) {
  const grad = ctx.createLinearGradient(0, 0, 0, 92);
  grad.addColorStop(0, '#1a1440');
  grad.addColorStop(1, '#4a2456');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 92);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 92);
  ctx.clip();
  ctx.globalAlpha = 0.13;
  batikClouds(ctx, 880, -30, 420, 130, 7);
  ctx.restore();
  shadowText(ctx, title, 28, 52, 40, '#ffe9b0');
  text(ctx, sub, 30, 80, 17, '#e8cfa0', 'left', 600);
  chip(1010, 22, 'COINS', fmt(S.coins));
  chip(1156, 22, 'CAUGHT', String(S.counters.caught), '#7fd08a');
}

// ---------- play screen ----------
function drawScene() {
  const p = phase();
  const horizon = 402;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, p.sky[0]);
  sky.addColorStop(0.62, p.sky[1]);
  sky.addColorStop(1, p.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 884, horizon);
  // sun / moon
  const total = PHASES.reduce((a, ph) => a + PHASE_LEN[ph.id], 0);
  let elapsed = 0;
  for (let i = 0; i < S.phaseIdx; i++) elapsed += PHASE_LEN[PHASES[i].id];
  elapsed += S.phaseT;
  const frac = elapsed / total;
  const sunX = 90 + frac * 700;
  const sunY = horizon - 26 - Math.sin(frac * Math.PI) * 250;
  if (p.id === 'night') {
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % 884;
      const sy = (i * 97) % 300;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + ((i * 29) % 60) / 100})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.beginPath();
    ctx.arc(720, 110, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#f2ecd8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(708, 100, 26, 0, Math.PI * 2);
    ctx.fillStyle = p.sky[0];
    ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 96);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(0.35, 'rgba(255,160,80,0.45)');
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 100, sunY - 100, 200, 200);
    ctx.beginPath();
    ctx.arc(sunX, sunY, p.id === 'dusk' ? 44 : 34, 0, Math.PI * 2);
    ctx.fillStyle = p.id === 'dusk' ? '#ffb35c' : '#fff0b8';
    ctx.fill();
  }
  // clouds (rain/storm darken them)
  const cloudColor = weather().id === 'storm' || weather().id === 'rain' ? 'rgba(40,44,72,0.85)'
    : p.id === 'dusk' ? 'rgba(120,52,86,0.75)' : 'rgba(255,244,230,0.8)';
  ctx.fillStyle = cloudColor;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 211 + S.time * (6 + i * 2)) % 1020) - 80;
    const cy = 56 + (i % 3) * 52;
    for (const [ox, oy, r] of [[0, 0, 34], [38, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawIslands(ctx, horizon, S.time, p.id === 'night' || p.id === 'dusk');
  // sea
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  if (p.id === 'dusk') { sea.addColorStop(0, '#7a3d63'); sea.addColorStop(0.25, '#3d4a7d'); sea.addColorStop(1, '#16264d'); }
  else if (p.id === 'night') { sea.addColorStop(0, '#1d2f57'); sea.addColorStop(1, '#0a1730'); }
  else if (p.id === 'dawn') { sea.addColorStop(0, '#c47a5a'); sea.addColorStop(0.3, '#4a6d9b'); sea.addColorStop(1, '#1d3a63'); }
  else { sea.addColorStop(0, '#3d97c4'); sea.addColorStop(1, '#17507d'); }
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, 884, H - horizon);
  // sun glitter path
  if (p.id !== 'night') {
    ctx.fillStyle = 'rgba(255,190,100,0.35)';
    for (let i = 0; i < 14; i++) {
      const gy = horizon + 8 + i * 18;
      const gw = 26 + i * 4 + Math.sin(S.time * 3 + i * 1.7) * 14;
      ctx.fillRect(sunX - gw / 2, gy, gw, 3);
    }
  }
  drawWaves(ctx, horizon + 16, H - 70, S.time, p.id === 'dusk' ? '#ffb35c' : '#cfeaf7');
  if (weather().id === 'rain' || weather().id === 'storm') {
    ctx.strokeStyle = 'rgba(200,225,245,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const drops = weather().id === 'storm' ? 130 : 80;
    for (let i = 0; i < drops; i++) {
      const rx = (i * 67 + S.time * 420) % 900;
      const ry = (i * 113 + S.time * 620) % 700;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
  }
  // boat + rod
  const bend = S.mode === 'reeling' ? clamp(S.tension / 100, 0.15, 1)
    : S.mode === 'bite' ? 0.55 : S.mode === 'charging' ? 0.25 + S.charge * 0.3 : 0.12;
  const tip = drawBoat(ctx, 288, 478, S.time, bend, 1.06);
  // line + bobber / fish
  ctx.strokeStyle = 'rgba(255,250,235,0.92)';
  ctx.lineWidth = 2;
  if (S.mode === 'casting' && S.bobber) {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + S.bobber.x) / 2, Math.min(tip.y, S.bobber.y) - 40, S.bobber.x, S.bobber.y);
    ctx.stroke();
    drawLure(S.bobber.x, S.bobber.y);
  } else if ((S.mode === 'waiting' || S.mode === 'bite') && S.bobber) {
    const bobY = S.bobber.ty + Math.sin(S.time * 2.6) * 3 + (S.mode === 'bite' ? Math.sin(S.time * 22) * 7 : 0);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + S.bobber.tx) / 2, Math.max(tip.y, bobY) + 46, S.bobber.tx, bobY);
    ctx.stroke();
    drawLure(S.bobber.tx, bobY);
    if (S.mode === 'bite') {
      drawSplash(ctx, S.bobber.tx, bobY + 6, S.time, 0.9);
      shadowText(ctx, 'BITE!', S.bobber.tx, bobY - 44, 44, '#ffd94d', 'center');
    }
  } else if (S.mode === 'reeling' && S.fish) {
    const sp = S.fish.species;
    const fx = 742 - S.progress * 1.15 + Math.sin(S.time * 3.1) * 16;
    const jump = Math.abs(Math.sin(S.time * 2.4));
    const fy = 512 - jump * 92 - S.progress * 0.25;
    const angle = Math.cos(S.time * 2.4) * 0.65 - 0.15;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.min(tip.y, fy) - 66 - S.tension * 0.3, fx - 62, fy - 4);
    ctx.stroke();
    drawFish(ctx, fx, fy, 128 + sp.strength * 44, sp, angle, -1);
    drawSplash(ctx, fx, 516, S.time, 1.15);
    // tension + progress bars
    drawTensionBar(196, 596, 500);
  } else if (S.mode === 'caught' && S.fish) {
    const sp = S.fish.species;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(560, 300, 618, 396);
    ctx.stroke();
    drawFish(ctx, 648, 408, 150, sp, -0.35, -1);
    drawSplash(ctx, 648, 512, S.time, 1.0);
  } else if (S.mode === 'charging') {
    // aim arc preview
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    const tx = 470 + S.charge * 330;
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, tip.y - 170, tx, 478);
    ctx.strokeStyle = 'rgba(255,233,176,0.8)';
    ctx.stroke();
    ctx.setLineDash([]);
    rr(ctx, 296, 596, 300, 26, 8);
    ctx.fillStyle = 'rgba(14,20,42,0.85)';
    ctx.fill();
    rr(ctx, 300, 600, 292 * S.charge, 18, 6);
    ctx.fillStyle = S.charge > 0.82 ? '#ff8a5c' : '#7fd08a';
    ctx.fill();
    text(ctx, 'CAST POWER', 446, 588, 15, '#ffe9b0', 'center', 800, 'Verdana, sans-serif');
  }
}
function drawLure(x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#d83a2e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 3, 7, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#f6f0e2';
  ctx.fill();
  ctx.strokeStyle = '#7a1f16';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.stroke();
}
function drawTensionBar(x, y, w) {
  const [gLo, gHi] = greenZone();
  panel(ctx, x - 14, y - 34, w + 28, 86, 'rgba(14,20,42,0.88)');
  text(ctx, 'LINE TENSION — stay in the GREEN', x, y - 12, 15, '#ffe9b0', 'left', 800, 'Verdana, sans-serif');
  text(ctx, `REEL ${Math.round(S.progress)}%`, x + w, y - 12, 16, '#7fd08a', 'right', 800);
  rr(ctx, x, y, w, 22, 8);
  ctx.fillStyle = '#26304d';
  ctx.fill();
  // zones
  ctx.fillStyle = 'rgba(87,182,232,0.55)';
  ctx.fillRect(x + 2, y + 2, (gLo / 100) * w - 2, 18);
  ctx.fillStyle = 'rgba(90,200,110,0.85)';
  ctx.fillRect(x + (gLo / 100) * w, y + 2, ((gHi - gLo) / 100) * w, 18);
  ctx.fillStyle = 'rgba(216,58,46,0.8)';
  ctx.fillRect(x + (gHi / 100) * w, y + 2, w - (gHi / 100) * w - 2, 18);
  text(ctx, 'GREEN', x + ((gLo + gHi) / 200) * w, y + 17, 13, '#0d2b16', 'center', 900, 'Verdana, sans-serif');
  text(ctx, 'SNAP!', x + w - 30, y + 17, 13, '#ffffff', 'center', 900, 'Verdana, sans-serif');
  const mx = x + clamp(S.tension, 0, 100) / 100 * w;
  ctx.beginPath();
  ctx.moveTo(mx, y - 5);
  ctx.lineTo(mx - 8, y - 16);
  ctx.lineTo(mx + 8, y - 16);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillRect(mx - 2, y - 4, 4, 30);
  // progress
  rr(ctx, x, y + 28, w, 12, 6);
  ctx.fillStyle = '#26304d';
  ctx.fill();
  rr(ctx, x + 2, y + 30, (w - 4) * clamp(S.progress, 0, 100) / 100, 8, 4);
  ctx.fillStyle = '#7fd08a';
  ctx.fill();
}

function drawPlayPanel() {
  const x = 884;
  ctx.fillStyle = '#141b38';
  ctx.fillRect(x, 0, W - x, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, W - x, H);
  ctx.clip();
  ctx.globalAlpha = 0.13;
  batikClouds(ctx, x, 560, W - x, 160, 11);
  ctx.restore();
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(x, 0, 3, H);
  // CAUGHT counter, huge
  text(ctx, 'CAUGHT', x + 26, 48, 17, '#cbb98f', 'left', 800, 'Verdana, sans-serif');
  shadowText(ctx, String(S.counters.caught), x + 24, 118, 84, '#7fd08a');
  text(ctx, `species ${speciesSeen()}/36 · medals ${S.questsDone.length}/24`, x + 150, 84, 16, '#e8cfa0', 'left', 700);
  text(ctx, `coins ${fmt(S.coins)}`, x + 150, 110, 20, '#ffd94d', 'left', 800);
  // day log
  panel(ctx, x + 18, 138, W - x - 36, 332);
  text(ctx, `DAY ${S.day} LOG — ${spot().name}`, x + 38, 170, 16.5, '#ffe9b0', 'left', 800);
  text(ctx, `${phase().name} · ${weather().name}`, x + 38, 193, 14.5, '#a8c8e8', 'left', 700);
  let ly = 224;
  if (!S.log.length) text(ctx, 'No fish yet today. Cast!', x + 38, ly, 16, '#cbb98f');
  for (const entry of S.log.slice(0, 8)) {
    text(ctx, entry.label, x + 38, ly, 16.5, '#f2e8d2', 'left', 600);
    text(ctx, `${fmt(entry.value)}`, W - 42, ly, 17, '#ffd94d', 'right', 800);
    ly += 27;
  }
  ctx.strokeStyle = 'rgba(232,184,92,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + 38, ly - 14);
  ctx.lineTo(W - 42, ly - 14);
  ctx.stroke();
  text(ctx, `sold today ${fmt(S.soldToday)} · basket ${fmt(basketValue())}`, x + 38, ly + 12, 14.5, '#a8c8e8', 'left', 700);
  // DAY WORTH
  text(ctx, 'DAY WORTH', x + 26, 508, 17, '#cbb98f', 'left', 800, 'Verdana, sans-serif');
  shadowText(ctx, `${fmt(dayWorth())} coins`, x + 24, 560, 46, '#ffd94d');
  const lead = dayWorth() - S.rivalTarget;
  text(ctx, `rival ${S.rivalName}: ${fmt(S.rivalTarget)}`, x + 26, 590, 16, '#e8cfa0', 'left', 700);
  text(ctx, lead >= 0 ? `YOU LEAD by ${fmt(lead)}!` : `${fmt(-lead)} behind — keep fishing!`, x + 26, 614, 17, lead >= 0 ? '#7fd08a' : '#ff9a8a', 'left', 800);
  button(x + 24, 628, 160, 40, 'SELL BASKET (S)', () => sellBasket(), { fill: '#2e6b34' });
  button(x + 196, 628, 160, 40, 'SHOP (B)', () => { S.screen = 'shop'; }, {});
}
function drawPlay() {
  drawScene();
  // title + chips over the scene
  shadowText(ctx, 'JALA SENJA', 26, 58, 46, '#ffe9b0');
  text(ctx, '36 Species · 8 Archipelago Spots · One Legendary Baruna', 28, 84, 17, '#f2e2b8', 'left', 700);
  senjaMeter(486, 16, 380);
  chip(26, 98, `DAY ${S.day} · ${phase().name.toUpperCase()}`, weather().name, '#a8c8e8');
  chip(166, 98, 'SPOT', spot().name.split(' ').slice(0, 2).join(' '), '#ffe9b0');
  // message bar
  rr(ctx, 26, 636, 832, 34, 9);
  ctx.fillStyle = 'rgba(10,14,32,0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,184,92,0.55)';
  ctx.stroke();
  text(ctx, S.message, 442, 659, 16.5, '#f6ecd2', 'center', 700);
  drawPlayPanel();
}

// ---------- shop ----------
function drawShop() {
  ctx.fillStyle = '#171233';
  ctx.fillRect(0, 0, W, H);
  headerBar('HARBOUR SHOP', 'Rods, baits, boats and charms — sell the basket, upgrade the kit');
  const kindColor = { Rod: '#57b6e8', Bait: '#7fd08a', Boat: '#ffb35c', Accessory: '#c792ea' };
  GEAR.forEach((item, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 24 + col * 288;
    const y = 108 + row * 88;
    const owned = S.owned.includes(item.id);
    const equipped = S.equipped[item.kind] === item.id;
    panel(ctx, x, y, 276, 80, equipped ? 'rgba(46,80,52,0.95)' : 'rgba(20,26,54,0.92)');
    text(ctx, item.kind.toUpperCase(), x + 16, y + 24, 12, kindColor[item.kind], 'left', 800, 'Verdana, sans-serif');
    text(ctx, item.name, x + 16, y + 46, 17.5, '#f6ecd2', 'left', 800);
    text(ctx, item.effect, x + 16, y + 67, 12.5, '#cbb98f', 'left', 600);
    const label = equipped ? 'EQUIPPED' : owned ? 'EQUIP' : `${fmt(item.price)} coins`;
    const afford = owned || S.coins >= item.price;
    rr(ctx, x + 176, y + 8, 92, 26, 7);
    ctx.fillStyle = equipped ? '#2e6b34' : afford ? '#8c5a1f' : '#4a3a3a';
    ctx.fill();
    text(ctx, label, x + 222, y + 26, 13, '#fff3d6', 'center', 800, 'Verdana, sans-serif');
    clickRegions.push({ x, y, w: 276, h: 80, action: () => buyOrEquip(item) });
  });
  // market + basket panel
  const x = 900;
  panel(ctx, x, 108, 356, 528);
  text(ctx, `MARKET — DAY ${S.day}`, x + 24, 146, 20, '#ffe9b0', 'left', 800);
  let ly = 180;
  for (const r of ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']) {
    text(ctx, r, x + 24, ly, 17, RARITY_COLOR[r], 'left', 700);
    const m = S.market ? S.market[r] : 1;
    text(ctx, `x${m.toFixed(2)}${isDusk() ? '  (DUSK x2!)' : ''}`, x + 332, ly, 17, isDusk() ? '#ffb35c' : '#f2e8d2', 'right', 800);
    ly += 32;
  }
  ctx.strokeStyle = 'rgba(232,184,92,0.5)';
  ctx.beginPath(); ctx.moveTo(x + 24, ly - 12); ctx.lineTo(x + 332, ly - 12); ctx.stroke();
  text(ctx, `BASKET — ${S.basket.length} fish`, x + 24, ly + 22, 19, '#ffe9b0', 'left', 800);
  ly += 54;
  for (const b of S.basket.slice(0, 5)) {
    const sp = speciesById[b.speciesId];
    text(ctx, `${sp.idName} ${b.kg.toFixed(1)} kg`, x + 24, ly, 15.5, '#f2e8d2', 'left', 600);
    text(ctx, fmt(b.value), x + 332, ly, 15.5, '#ffd94d', 'right', 800);
    ly += 26;
  }
  if (!S.basket.length) { text(ctx, 'Basket is empty.', x + 24, ly, 15.5, '#cbb98f'); ly += 26; }
  text(ctx, 'DAY WORTH', x + 24, 548, 15, '#cbb98f', 'left', 800, 'Verdana, sans-serif');
  shadowText(ctx, `${fmt(dayWorth())} coins`, x + 24, 586, 34, '#ffd94d');
  button(x + 24, 596, 308, 34, `SELL BASKET — ${fmt(basketValue())} coins (S)`, () => sellBasket(), { fill: '#2e6b34' });
  text(ctx, S.message, 24, 664, 16, '#f6ecd2', 'left', 700);
  button(1090, 648, 166, 34, 'BACK (B)', () => { S.screen = 'play'; });
}

// ---------- map ----------
function drawMap() {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1a2a5e');
  grad.addColorStop(1, '#0e3a5c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  headerBar('ARCHIPELAGO MAP', '8 spots from caldera lake to Baruna Deep — keys 1-8 or click to sail');
  // stylised island blobs
  ctx.fillStyle = 'rgba(46,107,80,0.85)';
  const blobs = [[200, 235, 190, 66], [465, 185, 170, 60], [330, 315, 160, 56], [780, 355, 190, 64], [1010, 225, 180, 62], [665, 455, 170, 58], [1090, 445, 150, 54], [285, 455, 150, 52]];
  for (const [bx, by, bw, bh] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, bw / 2, bh / 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,176,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // sailing route
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = 'rgba(255,233,176,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  SPOTS.forEach((sp, i) => {
    const px = 60 + sp.x * 0.95;
    const py = 150 + (sp.y - 250) * 0.95;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  SPOTS.forEach((sp, i) => {
    const px = 60 + sp.x * 0.95;
    const py = 150 + (sp.y - 250) * 0.95;
    const locked = boatTier() < sp.boat;
    const current = i === S.spotIdx;
    if (current) {
      ctx.beginPath();
      ctx.arc(px, py, 30 + Math.sin(S.time * 3) * 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(px, py, 21, 0, Math.PI * 2);
    ctx.fillStyle = locked ? '#4a4a5e' : current ? '#c94a2e' : '#8c5a1f';
    ctx.fill();
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    text(ctx, locked ? 'LOCK' : String(i + 1), px, py + 5, locked ? 10.5 : 19, '#ffffff', 'center', 900, 'Verdana, sans-serif');
    const label = sp.name;
    const tw = ctx.measureText(label).width;
    rr(ctx, px - 92, py + 26, 184, 42, 8);
    ctx.fillStyle = 'rgba(10,16,38,0.88)';
    ctx.fill();
    text(ctx, label, px, py + 45, 14.5, locked ? '#9aa3b8' : '#ffe9b0', 'center', 800);
    text(ctx, locked ? `needs boat tier ${sp.boat + 1}` : sp.biome, px, py + 62, 12, '#a8c8e8', 'center', 600);
    clickRegions.push({ x: px - 92, y: py - 24, w: 184, h: 92, action: () => { if (travelTo(i)) S.screen = 'play'; } });
  });
  // current spot panel
  const x = 24;
  panel(ctx, x, 556, 1232, 104);
  const sp = spot();
  text(ctx, `NOW: ${sp.name} — ${sp.biome}`, x + 24, 590, 21, '#ffe9b0', 'left', 800);
  text(ctx, sp.note, x + 24, 618, 16, '#f2e8d2', 'left', 600);
  const poolNames = spotPool(sp).map((s) => s.idName).join(' · ');
  text(ctx, `Bites here: ${poolNames}`, x + 24, 644, 14, '#a8c8e8', 'left', 600);
  text(ctx, `${phase().name} · ${weather().name}${isDusk() ? ' · DUSK TIDE x2 prices!' : ''}`, 1232, 590, 17, isDusk() ? '#ffb35c' : '#e8cfa0', 'right', 800);
}

// ---------- album + quests ----------
function drawAlbum() {
  ctx.fillStyle = '#1c1436';
  ctx.fillRect(0, 0, W, H);
  headerBar('SPECIES ALBUM', `36 species of the archipelago — recorded ${speciesSeen()}/36 · medals ${S.questsDone.length}/24`);
  SPECIES.forEach((sp, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 24 + col * 148;
    const y = 108 + row * 88;
    const rec = S.album[sp.id];
    panel(ctx, x, y, 140, 80, rec ? 'rgba(24,34,64,0.95)' : 'rgba(16,18,36,0.9)');
    drawFish(ctx, x + 70, y + 27, 74, sp, 0, 1, !rec);
    text(ctx, rec ? sp.idName : '???', x + 70, y + 58, 13.5, rec ? '#f6ecd2' : '#77809a', 'center', 800);
    text(ctx, rec ? `${sp.rarity} · x${rec.count} · ${rec.recordKg.toFixed(1)}kg` : sp.rarity, x + 70, y + 74, 11, RARITY_COLOR[sp.rarity], 'center', 700, 'Verdana, sans-serif');
  });
  // right rail: gunungan, Baruna, medals
  const x = 924;
  panel(ctx, x, 108, 332, 528);
  drawGunungan(ctx, x + 52, 196, 150, 0.95);
  text(ctx, 'LEGENDARY', x + 104, 142, 14, '#ffc94d', 'left', 800, 'Verdana, sans-serif');
  shadowText(ctx, 'BARUNA', x + 102, 182, 40, '#ffc94d');
  text(ctx, 'Lord of the Dusk Tide', x + 104, 208, 16, '#f2e2b8', 'left', 700);
  const barunaRec = S.album.baruna;
  text(ctx, barunaRec ? `CAUGHT x${barunaRec.count} · ${barunaRec.recordKg.toFixed(1)} kg` : 'Not yet caught.', x + 104, 234, 15, barunaRec ? '#7fd08a' : '#ff9a8a', 'left', 800);
  text(ctx, 'Rises only in the Dusk Tide,', x + 104, 258, 14, '#cbb98f', 'left', 600);
  text(ctx, 'in deep water. 3,000 coins.', x + 104, 278, 14, '#cbb98f', 'left', 600);
  drawFish(ctx, x + 166, 330, 190, speciesById.baruna, -0.08, 1, !barunaRec);
  ctx.strokeStyle = 'rgba(232,184,92,0.5)';
  ctx.beginPath(); ctx.moveTo(x + 24, 372); ctx.lineTo(x + 308, 372); ctx.stroke();
  text(ctx, `MEDALS ${S.questsDone.length}/24`, x + 24, 402, 18, '#ffe9b0', 'left', 800);
  let ly = 430;
  const nextQuests = QUESTS.filter((q) => !S.questsDone.includes(q.id)).slice(0, 5);
  const doneQuests = QUESTS.filter((q) => S.questsDone.includes(q.id)).slice(-2);
  for (const q of doneQuests) {
    text(ctx, `★ ${q.name}`, x + 24, ly, 14.5, '#7fd08a', 'left', 700);
    ly += 24;
  }
  for (const q of nextQuests) {
    const cur = Math.min(metricValue(q.metric), q.target);
    text(ctx, `☆ ${q.name}`, x + 24, ly, 14.5, '#f2e8d2', 'left', 700);
    text(ctx, `${typeof cur === 'number' && cur % 1 ? cur.toFixed(1) : cur}/${q.target} · ${q.reward}c`, x + 308, ly, 13, '#ffd94d', 'right', 700);
    ly += 24;
  }
  text(ctx, '4 legendary: Banyu Biru · Ratna Segara', x + 24, 612, 13.5, '#cbb98f', 'left', 600);
  text(ctx, 'Guntur Samudra · BARUNA', x + 24, 632, 13.5, '#ffc94d', 'left', 700);
}

// ---------- log screen ----------
function drawLog() {
  ctx.fillStyle = '#141b38';
  ctx.fillRect(0, 0, W, H);
  headerBar('CAPTAIN’S LOG', 'Daily market, rival race and the days behind you');
  panel(ctx, 24, 116, 600, 520);
  text(ctx, `DAY ${S.day} — ${spot().name}`, 52, 158, 22, '#ffe9b0', 'left', 800);
  let ly = 196;
  for (const entry of S.log) {
    text(ctx, entry.label, 52, ly, 18, '#f2e8d2', 'left', 600);
    text(ctx, `${fmt(entry.value)} coins`, 596, ly, 18, '#ffd94d', 'right', 800);
    ly += 34;
  }
  if (!S.log.length) text(ctx, 'Nothing caught yet today.', 52, ly, 18, '#cbb98f');
  text(ctx, 'DAY WORTH', 52, 560, 16, '#cbb98f', 'left', 800, 'Verdana, sans-serif');
  shadowText(ctx, `${fmt(dayWorth())} coins`, 52, 606, 42, '#ffd94d');
  panel(ctx, 656, 116, 600, 520);
  text(ctx, 'MARKET TODAY', 684, 158, 22, '#ffe9b0', 'left', 800);
  ly = 196;
  for (const r of ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary']) {
    text(ctx, r, 684, ly, 18, RARITY_COLOR[r], 'left', 700);
    text(ctx, `x${(S.market ? S.market[r] : 1).toFixed(2)}`, 1228, ly, 18, '#f2e8d2', 'right', 800);
    ly += 34;
  }
  text(ctx, `RIVAL: ${S.rivalName} — target ${fmt(S.rivalTarget)}`, 684, ly + 16, 18, '#ffb35c', 'left', 800);
  ly += 64;
  text(ctx, 'PAST DAYS', 684, ly, 18, '#ffe9b0', 'left', 800);
  ly += 34;
  for (const d of S.pastDays) {
    text(ctx, `Day ${d.day}: ${fmt(d.worth)} coins vs ${d.rival} ${fmt(d.rivalTarget)}`, 684, ly, 16, '#f2e8d2', 'left', 600);
    text(ctx, d.beatRival ? 'WON' : 'lost', 1228, ly, 16, d.beatRival ? '#7fd08a' : '#ff9a8a', 'right', 800);
    ly += 30;
  }
  if (!S.pastDays.length) text(ctx, 'Your first day is still being written.', 684, ly, 16, '#cbb98f');
}

function render() {
  clickRegions = [];
  if (S.screen === 'shop') drawShop();
  else if (S.screen === 'map') drawMap();
  else if (S.screen === 'album') drawAlbum();
  else if (S.screen === 'log') drawLog();
  else drawPlay();
  if (S.popup && S.popupT > 0) {
    const a = clamp(S.popupT, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    const w = Math.max(360, S.popup.msg.length * 13.5);
    panel(ctx, W / 2 - w / 2, 96, w, 52, 'rgba(20,16,44,0.94)');
    text(ctx, S.popup.msg, W / 2, 131, 23, S.popup.color, 'center', 800);
    ctx.restore();
  }
  footerControls();
}

// ---------- input ----------
function pressAction() {
  initAudio();
  if (S.screen !== 'play') return;
  if (S.mode === 'idle') startCharge();
  else if (S.mode === 'bite') hookFish();
  else if (S.mode === 'waiting') {
    S.biteTimer += 1.2;
    S.message = 'Splashing scares them — wait for the BITE!';
  }
}
function releaseAction() {
  if (S.screen !== 'play') return;
  if (S.mode === 'charging') releaseCast();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') {
    e.preventDefault();
    S.holding = true;
    pressAction();
  } else if (k >= '1' && k <= '8') {
    if (travelTo(Number(k) - 1)) S.screen = 'play';
  } else if (k === 'b') { initAudio(); S.screen = S.screen === 'shop' ? 'play' : 'shop'; }
  else if (k === 'm') { initAudio(); S.screen = S.screen === 'map' ? 'play' : 'map'; }
  else if (k === 'a') { initAudio(); S.screen = S.screen === 'album' ? 'play' : 'album'; }
  else if (k === 'l') { initAudio(); S.screen = S.screen === 'log' ? 'play' : 'log'; }
  else if (k === 's') { initAudio(); sellBasket(); }
  else if (k === 'escape') S.screen = 'play';
  else if (k === 'n') { const m = toggleMute(); showPopup(m ? 'Sound off' : 'Gamelan on', '#a8c8e8'); }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    S.holding = false;
    releaseAction();
  }
});
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  const p = canvasPos(e);
  for (const r of clickRegions) {
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
      r.action();
      return;
    }
  }
  S.mouseDown = true;
  pressAction();
});
window.addEventListener('mouseup', () => {
  if (S.mouseDown) releaseAction();
  S.mouseDown = false;
});
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  S.aimX = p.x;
  if (S.mode === 'charging' && S.mouseDown) {
    S.charge = clamp((p.x - 470) / 330, 0.05, 1);
  }
});

// ---------- deterministic demo state for screenshots ----------
function demoState(screen) {
  seedRng(20261213);
  S = freshState();
  S.day = 4;
  S.phaseIdx = 2; // DUSK TIDE
  S.phaseT = 12;
  S.weatherIdx = 1; // cloudy
  S.spotIdx = 4; // Banda Sea Wall
  S.spotsFished = [0, 1, 2, 3, 4, 5];
  S.coins = 864;
  S.owned = ['rod-bamboo', 'rod-rattan', 'rod-teak', 'bait-rice', 'bait-shrimp', 'bait-crab', 'boat-canoe', 'boat-tanja', 'acc-hat'];
  S.equipped = { Rod: 'rod-teak', Bait: 'bait-crab', Boat: 'boat-tanja', Accessory: 'acc-hat' };
  rollMarket();
  S.rivalName = 'Sari the Swift';
  S.rivalTarget = 1105;
  S.counters = {
    caught: 17, rareCaught: 4, epicCaught: 1, legendCaught: 0, barunaCaught: 0,
    duskCaught: 6, nightCaught: 2, stormCaught: 1, rivalWins: 2, heaviestKg: 21.4,
  };
  S.soldToday = 262;
  const basketDemo = [
    ['tuna', 21.4, 286], ['kerapu', 8.2, 198], ['kakap', 11.6, 176], ['tongkol', 6.4, 94],
    ['cakalang', 7.1, 88], ['gurame', 4.8, 72], ['bandeng', 2.6, 38], ['kembung', 0.7, 26],
  ];
  S.basket = basketDemo.map(([speciesId, kg, value]) => ({ speciesId, kg, value }));
  S.log = basketDemo.map(([speciesId, kg, value]) => ({
    label: `${speciesById[speciesId].idName} · ${kg.toFixed(1)} kg`, value,
  }));
  // album: 23 species recorded with counts and records
  SPECIES.slice(0, 23).forEach((sp, i) => {
    S.album[sp.id] = { count: 1 + ((i * 7) % 9), recordKg: Math.round((sp.minKg + (sp.maxKg - sp.minKg) * (0.35 + ((i * 13) % 50) / 100)) * 10) / 10 };
  });
  S.album.tuna = { count: 3, recordKg: 21.4 };
  S.questsDone = ['first-cast', 'ten-fish', 'album-8', 'album-18', 'rare-1', 'epic-1', 'dusk-5', 'rival-1', 'spots-4', 'heavy-10', 'gear-6'];
  S.pastDays = [
    { day: 3, worth: 1180, rival: 'Captain Bimo', rivalTarget: 1040, beatRival: true },
    { day: 2, worth: 720, rival: 'Rara of the Reefs', rivalTarget: 860, beatRival: false },
    { day: 1, worth: 540, rival: 'Pak Wiryo of Toba', rivalTarget: 480, beatRival: true },
  ];
  S.time = 12.34;
  if (screen === 'cover') {
    S.screen = 'play';
    S.mode = 'reeling';
    S.fish = { species: speciesById.tuna, kg: 24.8, value: 312 };
    S.tension = 62;
    S.progress = 68;
    S.reelT = 3.1;
    S.message = 'YELLOWFIN TUNA hooked — hold SPACE, stay in the green!';
  } else if (screen === 'shop') {
    S.screen = 'shop';
    S.message = 'Sell the basket, then upgrade: the Pinisi unlocks Baruna Deep.';
  } else if (screen === 'map') {
    S.screen = 'map';
  } else if (screen === 'album') {
    S.screen = 'album';
  } else {
    S.screen = 'play';
  }
}

// ---------- autotest: real play loop, scripted hands ----------
function runAutotest() {
  seedRng(987654321);
  S = freshState();
  rollMarket();
  const result = { steps: [], errors: [] };
  const before = S.counters.caught;
  let caught = false;
  for (let attempt = 0; attempt < 8 && !caught; attempt++) {
    startCharge();
    releaseCast(0.72);
    // casting -> waiting -> bite, stepping the real update loop
    for (let i = 0; i < 900 && S.mode !== 'bite'; i++) update(1 / 30);
    result.steps.push(`attempt ${attempt + 1}: mode=${S.mode} fish=${S.fish ? S.fish.species.id : 'none'}`);
    if (S.mode !== 'bite') break;
    hookFish();
    for (let i = 0; i < 2400 && S.mode === 'reeling'; i++) {
      S.holding = S.tension < 66;
      update(1 / 30);
    }
    S.holding = false;
    result.steps.push(`reel ended: mode=${S.mode} caught=${S.counters.caught} basket=${S.basket.length}`);
    if (S.counters.caught > before) caught = true;
    S.mode = 'idle';
    S.fish = null;
    S.bobber = null;
  }
  const coinsBeforeSell = S.coins;
  const sold = sellBasket();
  result.steps.push(`sold basket for ${sold}, coins ${coinsBeforeSell} -> ${S.coins}`);
  const travelled = travelTo(2);
  result.steps.push(`travel to spot 3 (${SPOTS[2].name}): ${travelled}, now at ${spot().name}`);
  const bought = buyOrEquip(gearById['bait-shrimp']);
  result.steps.push(`buy River Shrimp: ${bought}, coins=${S.coins}`);
  result.caughtBefore = before;
  result.caughtAfter = S.counters.caught;
  result.coinsAfterSell = coinsBeforeSell + sold;
  result.spotIdx = S.spotIdx;
  result.speciesTotal = SPECIES.length;
  result.spotsTotal = SPOTS.length;
  result.gearTotal = GEAR.length;
  result.questsTotal = QUESTS.length;
  result.legendaryTotal = SPECIES.filter((s) => s.rarity === 'Legendary').length;
  result.ok = caught && sold > 0 && travelled && S.counters.caught > before;
  const el = document.getElementById('autotest');
  el.textContent = JSON.stringify(result);
  el.style.display = 'block';
  console.log('AUTOTEST ' + JSON.stringify(result));
  S.screen = 'play';
  render();
}

// ---------- boot ----------
if (SHOT) {
  demoState(SHOT);
  render();
} else if (AUTOTEST) {
  runAutotest();
} else {
  seedRng((Date.now() % 2147483647) || 7);
  if (!load() || !S.market) rollMarket();
  S.message = 'Hold SPACE to charge your cast, release to throw. Dusk Tide doubles prices!';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
