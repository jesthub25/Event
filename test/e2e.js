// Botlarla uçtan uca test: tur akışı, 3.lük, final, ödüller, RoseAC kontrolü.
'use strict';
const mineflayer = require('mineflayer');
const { Rcon } = require('rcon-client');

const VERSION = process.argv[2];
const HUB = [0.5, -40.5], WAIT = [10.5, 10.5], JAIL = [50.5, -25.5];
let rcon, failed = 0, passed = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rc = async (c) => (await rcon.send(c)).replace(/§./g, '');
function check(ok, name, extra = '') {
  if (ok) passed++; else failed++;
  console.log(`${ok ? '  [OK]  ' : '  [HATA]'} ${name}${ok ? '' : ' ' + extra}`);
}
async function until(f, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if (await f()) return true; } catch (_) { /* tekrar */ } await sleep(50); }
  return false;
}
function makeBot(name) {
  return new Promise((resolve, reject) => {
    const b = mineflayer.createBot({ host: '127.0.0.1', port: 25565, username: name, version: VERSION, auth: 'offline', checkTimeoutInterval: 120000 });
    b.log_ = [];
    b.on('messagestr', (m, pos) => { if (pos !== 'game_info') { b.log_.push({ t: Date.now(), m }); if (name === 'Yetkili') console.log('    ' + m); } });
    b.on('error', (e) => console.log(name, e.message));
    b.on('kicked', (r) => console.log(name, 'atıldı', JSON.stringify(r)));
    const t = setTimeout(() => reject(new Error(name + ' giremedi')), 60000);
    b.once('spawn', () => { clearTimeout(t); resolve(b); });
  });
}
const near = (b, [x, z], d = 3) => b.entity && Math.hypot(b.entity.position.x - x, b.entity.position.z - z) < d;
const inRoom = (b) => b.entity && b.entity.position.x > 95 && b.entity.position.x < 145;
const count = (b, item) => b.inventory.slots.filter((i) => i && i.name === item).reduce((n, i) => n + i.count, 0);
const said = (b, re, from = 0) => b.log_.slice(from).find((l) => re.test(l.m));
/** Başka bir oyuncunun istemcisinde görünmez mi (varlık bayrağı 0x20) */
const unseen = (by, n) => { const e = bots[by].players[n] && bots[by].players[n].entity; if (!e) throw new Error('görüş dışında'); return !!((e.metadata[0] || 0) & 0x20); };
/** Oyuncunun görünmezlik etkisi; yoksa boş */
const invis = async (n) => { const r = await rc(`data get entity ${n} ${/^1\.20(\.[1-4])?$/.test(VERSION) ? 'ActiveEffects' : 'active_effects'}`); return /invisibility|Id: 14\b/i.test(r) ? r : ''; };
const mark = (...bs) => bs.map((b) => b.log_.length);

let bots = {}, staff;
const all = () => Object.values(bots);

/** Eventi açar, verilenleri sokar. */
async function open(names) {
  await rc('event durdur');
  await sleep(1500); // önceki eventin ödülleri
  for (const n of names) await rc(`clear ${n}`);
  for (const n of names) await rc(`tp ${n} 0 -60 -40`);
  await sleep(700);
  await rc('event baslat 20:00');
  for (const n of names) { bots[n].chat('/event'); await sleep(120); }
  const ok = await until(() => names.every((n) => near(bots[n], WAIT, 6)), 8000);
  check(ok, `${names.length} oyuncu katıldı`);
}

/** Tüm katılımcıların duyduğu akışı izler. Maçlar "a ⚔ b (oda)" ile duyurulur. */
class Flow {
  constructor() { this.from = new Map(all().map((b) => [b, b.log_.length])); this.used = 0; }
  lines() {
    const seen = new Map();
    for (const b of all()) for (const l of b.log_.slice(this.from.get(b))) if (!seen.has(l.m)) seen.set(l.m, l.t);
    return [...seen].map(([m, t]) => ({ m, t })).sort((x, y) => x.t - y.t);
  }
  matches() { return this.lines().map((l) => ({ t: l.t, x: l.m.match(/(\w+) ⚔ (\w+) \((oda\d)\)/) })).filter((l) => l.x).map((l) => ({ t: l.t, a: l.x[1], b: l.x[2], oda: l.x[3] })); }
  async next(n, ms = 30000) {
    const ok = await until(() => this.matches().length >= this.used + n, ms);
    if (!ok) throw new Error(`${n} maç başlamadı:\n` + this.lines().map((l) => l.m).join('\n'));
    const out = this.matches().slice(this.used, this.used + n);
    this.used += n;
    await until(() => out.every((m) => inRoom(bots[m.a]) && inRoom(bots[m.b])), 5000);
    return out;
  }
  has(re) { return this.lines().some((l) => re.test(l.m)); }
}
const start = () => sleep(4300); // 3-2-1
const kill = (n) => rc(`kill ${n}`);

async function main() {
  rcon = await Rcon.connect({ host: '127.0.0.1', port: 25575, password: 'test', timeout: 10000 });
  staff = await makeBot('Yetkili');
  await rc('op Yetkili');
  await rc('gamerule doImmediateRespawn false');
  await rc('tp Yetkili 50 -60 -25');
  await sleep(1500);
  staff.chat('/kontrolalani oyuncu');
  await sleep(700);
  await rc('tp Yetkili 55 -60 -25');
  await sleep(700);
  staff.chat('/kontrolalani yetkili');
  await sleep(500);
  JAIL[0] = 50; JAIL[1] = -25;
  await rc('item replace entity Yetkili hotbar.0 with minecraft:iron_sword');
  await rc('item replace entity Yetkili armor.head with minecraft:iron_helmet');
  await sleep(500);
  staff.chat('/event kit ayarla 20:00');
  check(await until(() => said(staff, /kiti kaydedildi/)), 'Kit kaydedildi');
  await rc('clear Yetkili');
  const names = ['Ali', 'Veli', 'Can', 'Ece', 'Efe', 'Nil', 'Su'];
  for (const n of names) bots[n] = await makeBot(n);
  await sleep(1000);

  console.log('\n== 0) Dolu envanterle girilmez');
  await rc('event baslat 20:00');
  await rc('give Ali minecraft:dirt 1');
  await sleep(500);
  bots.Ali.chat('/event');
  check(await until(() => said(bots.Ali, /Envanterini tamamen boşalt/)), 'Uyarı geldi');

  console.log('\n== 1) 7 kişi, 2 oda: aşamalar, açıkta kalan, yarı final, 3.lük, final, ödüller');
  await open(names);
  check(await until(() => names.slice(1).every((n) => unseen('Ali', n)) && unseen('Veli', 'Ali')), 'Bekleme alanında herkes birbirine görünmez');
  const eff = await invis('Ali');
  check(/show_?particles: ?0b/i.test(eff) && /show_?icon: ?0b/i.test(eff), 'Görünmezlik parçacıksız ve simgesiz', eff);
  let f = new Flow();
  let w = await f.next(2);
  check(await until(() => w.every((m) => !unseen(m.a, m.b) && !unseen(m.b, m.a))), 'Odadakiler birbirini görüyor');
  check(new Set(w.flatMap((m) => [m.a, m.b])).size === 4 && w[0].oda !== w[1].oda, 'İki oda aynı anda doldu');
  check(w.every((m) => [m.a, m.b].every((n) => count(bots[n], 'iron_sword') === 1 && count(bots[n], 'iron_helmet') === 1)), 'Kit slotlarıyla verildi');
  await start();
  await kill(w[0].a);
  await sleep(4000);
  check(f.matches().length === 2, 'Diğer oda bitmeden yeni maç başlamadı');
  check(!!(await invis(w[0].b)) && near(bots[w[0].b], WAIT, 8), 'Kazanan bekleme alanına dönünce yine görünmez');
  await kill(w[1].a);
  check(await until(() => near(bots[w[1].a], HUB, 6) && near(bots[w[0].a], HUB, 6)), 'Elenenler hub\'da');
  w = await f.next(1);
  const waiting = names.filter((n) => said(bots[n], /Eşin yok/, f.from.get(bots[n])));
  check(waiting.length === 1, 'Açıkta kalan tek kişiye haber verildi', waiting.join());
  await start();
  await kill(w[0].b);
  const lastDead = w[0].b;
  w = await f.next(1);
  check(w[0].a === waiting[0] && w[0].b === lastDead, 'Açıkta kalan, son ölen oyuncuyla eşleşti', JSON.stringify(w));
  await start();
  await kill(lastDead);
  check(await until(() => f.has(/YARI FİNAL/), 20000), 'Yarı final duyuruldu');
  w = await f.next(2);
  await start();
  await kill(w[0].a); await sleep(300); await kill(w[1].b);
  const losers = [w[0].a, w[1].b].sort(), finalists = [w[0].b, w[1].a].sort();
  await sleep(1500);
  check(losers.every((n) => near(bots[n], WAIT, 8)), 'Yarı final kaybedenleri bekleme alanında');
  w = await f.next(1);
  check([w[0].a, w[0].b].sort().join() === losers.join(), '3.lük maçını yarı final kaybedenleri yapıyor');
  await start();
  await kill(w[0].a);
  const third = w[0].b;
  check(await until(() => said(bots[third], /3\. oldun/)), '3. belli oldu');
  w = await f.next(1);
  check(f.has(/FİNAL \w+ ⚔ \w+/) && [w[0].a, w[0].b].sort().join() === finalists.join(), 'Final iki yarı final kazananı arasında');
  await start();
  await kill(w[0].a);
  const champ = w[0].b, second = w[0].a;
  check(await until(() => f.has(/SONUÇLARI/)), 'Sonuç duyuruldu');
  check(f.has(new RegExp(`1\\. ${champ} \\(\\d kill\\)`)) && f.has(new RegExp(`2\\. ${second} `)) && f.has(new RegExp(`3\\. ${third} `)), 'Sıralama doğru');
  check(await until(() => count(bots[champ], 'diamond') === 5 && count(bots[second], 'diamond') === 3 && count(bots[third], 'diamond') === 1),
    'Ödüller 1., 2. ve 3. oyuncuda', [champ, second, third].map((n) => count(bots[n], 'diamond')).join());
  check(await until(() => names.every((n) => near(bots[n], HUB, 6) && count(bots[n], 'iron_sword') === 0)), 'Herkes hub\'da, kit kimsede kalmadı');
  let still = []; for (const n of names) if (await invis(n)) still.push(n);
  check(!still.length, 'Event bitince kimse görünmez kalmadı', still.join());

  console.log('\n== 2) Maçtaki oyuncu RoseAC kontrolüne çekilir (4 kişi)');
  const four = names.slice(0, 4);
  await open(four);
  f = new Flow();
  w = await f.next(2);
  await start();
  const bad = w[0].a, left = w[0].b, other = w[1];
  let hp = bots[other.b].health;
  const hit = async () => { hp = bots[other.b].health; await bots[other.a].attack(bots[other.a].players[other.b].entity); await sleep(900); return hp - bots[other.b].health; };
  check(await hit() > 0, 'Vuruş işliyor');
  staff.chat(`/roseac dondur ${other.a}`);
  await sleep(800);
  check(await hit() <= 0, 'RoseAC\'nin iptal ettiği vuruş maçta işlemiyor');
  staff.chat(`/roseac dondur ${other.a}`);
  await sleep(500);
  let [ml] = mark(bots[left]);
  staff.chat(`/kontrol ${bad}`);
  check(await until(() => said(bots[bad], /eventten çıkarıldın/)), 'Kontrole çekilen eventten çıktı');
  check(await until(() => near(bots[bad], JAIL, 4)), 'Kontrol alanında', String(bots[bad].entity.position));
  check(count(bots[bad], 'iron_sword') === 0, 'Kiti silindi');
  check(!(await invis(bad)), 'Kontroldeki görünür');
  check(await until(() => said(bots[left], /Rakibin hile kontrolüne alındı/, ml) && near(bots[left], WAIT, 6)), 'Rakibi bekleme alanında sırasını bekliyor');
  check(!said(bots[left], /Tura yükseldin/, ml), 'Maç kazanılmış sayılmadı');
  await sleep(2500);
  check(near(bots[bad], JAIL, 4), 'Kontroldeki geri çekilmedi');
  await kill(other.b);
  w = await f.next(1);
  check(w[0].a === left && w[0].b === other.b, 'Rakipsiz kalan, son ölen oyuncuyla oynuyor', JSON.stringify(w));
  staff.chat(`/kontrol iptal ${bad}`);
  check(await until(() => near(bots[bad], HUB, 4)), 'Kontrol iptalinde odaya değil hub\'a döndü', String(bots[bad].entity.position));
  await start();
  await kill(other.b);
  w = await f.next(1);
  check([w[0].a, w[0].b].sort().join() === [left, other.a].sort().join(), 'Final doğru');
  await start();
  await kill(other.a);
  check(await until(() => f.has(new RegExp(`1\\. ${left} `)) && f.has(new RegExp(`2\\. ${other.a} `)) && f.has(new RegExp(`3\\. ${other.b} `))), 'Sıralama doğru, kontroldeki yok');
  await until(() => four.every((n) => near(bots[n], HUB, 6)));

  console.log('\n== 3) Biri yarı finalde, biri finale kalmışken kontrole çekilir');
  await open(four);
  f = new Flow();
  w = await f.next(2);
  await start();
  await kill(w[0].b); await kill(w[1].b);
  const lost = [w[0].b, w[1].b].sort(), gone = w[0].a, stay = w[1].a;
  check(await until(() => near(bots[gone], WAIT, 6), 8000), 'Finalist bekleme alanında');
  staff.chat(`/kontrol ${gone}`);
  check(await until(() => near(bots[gone], JAIL, 4)), 'Finalist kontrol alanında');
  w = await f.next(1);
  check([w[0].a, w[0].b].sort().join() === lost.join(), 'Kaybedenler oynuyor');
  await start();
  await kill(w[0].b);
  const up = w[0].a, down = w[0].b;
  w = await f.next(1);
  check([w[0].a, w[0].b].sort().join() === [up, stay].sort().join(), 'Kazanan boşalan finale çıktı');
  staff.chat(`/temiz ${gone}`);
  await start();
  await kill(stay);
  check(await until(() => f.has(new RegExp(`1\\. ${up} `)) && f.has(new RegExp(`2\\. ${stay} `)) && f.has(new RegExp(`3\\. ${down} `))), 'Sıralama doğru');
  await sleep(2000);

  console.log('\n== 4) Katılım sırasında kontrol, maçta çıkış, tekrar giriş');
  const five = names.slice(0, 5);
  await open(five);
  f = new Flow();
  staff.chat('/kontrol Ali');
  check(await until(() => near(bots.Ali, JAIL, 4) && said(bots.Ali, /eventten çıkarıldın/)), 'Bekleyen oyuncu kontrole çekilince çıktı');
  w = await f.next(2);
  check(!w.some((m) => m.a === 'Ali' || m.b === 'Ali'), 'Kontroldeki eşleşmedi');
  staff.chat('/temiz Ali');
  await start();
  const q = w[0].a;
  bots[q].quit();
  check(await until(() => said(bots[w[0].b], /Tura yükseldin/, f.from.get(bots[w[0].b]))), 'Rakibi çıkan tur atladı');
  await sleep(1000);
  bots[q] = await makeBot(q);
  check(await until(() => near(bots[q], HUB, 4), 6000) && count(bots[q], 'iron_sword') === 0, 'Tekrar girince hub\'da ve kitsiz', String(bots[q].entity.position));
  check(!(await invis(q)), 'Tekrar girince görünür');
  await rc('event durdur');
  check(await until(() => five.filter((n) => n !== 'Ali').every((n) => near(bots[n], HUB, 6) && count(bots[n], 'iron_sword') === 0)), 'Durdurulunca herkes hub\'da ve kitsiz');

  console.log('\n== 5) Katılmadan alana giren (op) ve kendi iksiri olan');
  await open(['Ali', 'Veli']);
  await rc('tp Yetkili 5 -60 5');
  check(await until(() => unseen('Ali', 'Yetkili'), 4000), 'Alana giren yetkili görünmez oldu');
  await rc('tp Yetkili 5 -60 -10');
  check(await until(() => !unseen('Ali', 'Yetkili'), 4000), 'Alandan çıkınca görünür oldu');
  await rc('effect give Yetkili minecraft:invisibility 600 0');
  await rc('tp Yetkili 5 -60 5'); await sleep(1500);
  await rc('tp Yetkili 5 -60 -10'); await sleep(1500);
  check(!!(await invis('Yetkili')), 'Kendi görünmezlik iksirine dokunulmadı');
  await rc('effect clear Yetkili');
  await rc('tp Yetkili 5 -60 5');
  check(await until(async () => !!(await invis('Yetkili')), 4000), 'Yine görünmez');
  await rc('event durdur');
  check(await until(async () => !(await invis('Yetkili')) && !(await invis('Ali')) && !(await invis('Veli')), 4000), 'Event durunca hepsi görünür');
}

main().catch((e) => { failed++; console.log('[HATA] ' + (e.stack || e)); }).finally(() => {
  console.log(`\nSonuç: ${passed} başarılı, ${failed} hatalı`);
  process.exit(failed ? 1 : 0);
});
