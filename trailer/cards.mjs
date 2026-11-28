// The words: each card a transparent PNG the size of the trailer, in the game's own type (Cormorant Garamond, Inter).
// Two layouts: landscape (laid out for 1920x1080) and, for a frame as tall as it is wide or taller, portrait (laid out
// 1080 wide, clear of the phone apps' buttons and captions). Either is scaled to the plan's size.
//   node cards.mjs WORK    the cards the plan uses -> WORK/cards/<card>.png
import fs from 'fs';
import path from 'path';
import { HERE, loadPlan, loadPuppeteer, launch } from './lib.mjs';

const WORK = process.argv[2] || path.join(HERE, 'work'), plan = loadPlan(WORK);
const cap = (t) => `<div class="cap">${t}</div>`, capLong = (t) => `<div class="cap long">${t}</div>`;   // (long: a smaller hand, for three lines)
// the holiday card's words in the game's three languages (make_holiday.py --lang); the game's name as the game gives it in each
export const HOLIDAY = {
  en: { hello: 'Happy Holidays!', play: 'Play Kashtan for more fun!' },
  ru: { hello: 'С праздниками!', play: 'Играйте в «Каштан» — будет ещё веселее!' },
  lv: { hello: 'Priecīgus svētkus!', play: 'Spēlējiet „Kastaņu“ — būs vēl jautrāk!' },
};
function hol(){ return HOLIDAY[plan.lang] || HOLIDAY.en; }
// A Life of a Cat's words (make_cat.py --lang): its title, and the game's own lines about the cat, in the game's three languages; the end
// card the game's own title (its name in the language, the other two above it)
export const CATW = {
  en: { title: 'A Life of a Cat', name: 'Kashtan', others: 'Каштан · Kastaņa', lines: [
    'Our cat — nobody’s and everybody’s.<br>Black, with white socks and a white shirt-front,<br>out of nowhere as always.', 'It had caught a sparrow,<br>and would not let anyone near.',
    'The cat had taken up residence in the chestnut again,<br>draped over a limb like a black scarf.', 'The cat did not appreciate that.<br>A black streak, and gone.',
    'Kis-kis-kis… and there it was,<br>out of nowhere, as always.', 'Kis-kis-kis… it came<br>and sat under the window, looking up.'] },
  ru: { title: 'Жизнь кота', name: 'Каштан', others: 'Kashtan · Kastaņa', lines: [
    'Наш кот — ничей и общий.<br>Чёрный, в белых носочках и с белой манишкой,<br>как всегда — из ниоткуда.', 'Он поймал воробья<br>и никого к себе не подпускал.',
    'Кот опять поселился на каштане —<br>свесился с ветки, как чёрный шарф.', 'Коту это не понравилось.<br>Чёрная молния — и нет его.',
    'Кис-кис-кис… и вот он,<br>как всегда ниоткуда.', 'Кис-кис-кис… он пришёл<br>и сел под окном, глядя вверх.'] },
  lv: { title: 'Kaķa dzīve', name: 'Kastaņa', others: 'Kashtan · Каштан', lines: [
    'Mūsu kaķis — neviena un visu.<br>Melns, ar baltām zeķītēm un baltu krūtežu,<br>kā vienmēr — no nekurienes.', 'Tas bija noķēris zvirbuli<br>un nevienu klāt nelaida.',
    'Kaķis atkal bija apmeties kastaņā —<br>pārkāries pār zaru kā melna šalle.', 'Kaķim tas nepatika.<br>Melns zibens — un prom.',
    'Kis-kis-kis… un tur tas bija,<br>kā vienmēr — no nekurienes.', 'Kis-kis-kis… tas atnāca<br>un apsēdās zem loga, skatīdamies augšup.'] } };
function catw(){ return CATW[plan.lang] || CATW.en; }
// the cards; make_trailer.py's EDIT table says which shot each one goes over
export const CARDS = {
  intro: `<div class="cap"><div class="sub">Engelsa iela 78 · Rīga · 1984</div>A long gravel road, the garages, the old ladies’ gardens —<br>and at the end of it, to the right, the tree.</div>`,
  candles: cap('In May it lit a thousand white candles,<br>and the whole yard smelled of them.'),
  autumn: cap('Chestnuts fell like small brown planets,<br>cracking out of their green shells.'),
  chess: cap('Reykjavík, 1972: Fischer – Spassky, the sixth game.'),
  climb: cap('So thick with leaves you could hide inside it<br>from the whole world.'),
  conkers: cap('A chestnut — cool, glossy,<br>the colour of a violin.'),
  car: cap('My Formula 1: the Ferrari of 1984,<br>built from Salvo bricks.'),
  synagogue: capLong('The Great Choral Synagogue (Rīgas Horālā sinagoga) in Riga, Latvia,<br>was the city’s largest synagogue — completed in 1871<br>and burned down on July 4, 1941, during the Nazi occupation.'),
  roof: cap('All of Rīga from the roof of the tall house on Stabu,<br>and our chestnut over the roofs.'),
  title: `<div class="shade"></div><div class="end"><div class="ru">Каштан · Kastaņa</div><h1>Kashtan</h1><div class="tag">A meditation on a chestnut tree · Rīga, 1984</div>
    <div class="url">rioffe.github.io/kashtan</div><div class="langs">Plays in your browser · English · Русский · Latviešu</div></div>`,
  // the holiday promo's end card (make_holiday.py), in two parts that come in one after the other: laid out alike, each showing its own
  // lines; in the plan's language (HOLIDAY, below)
  holiday: `<div class="hshade"></div><div class="hol"><h2>${hol().hello}</h2><div class="play off">${hol().play}</div><div class="url off">rioffe.github.io/kashtan</div></div>`,
  'holiday-play': `<div class="hol"><h2 class="off">${hol().hello}</h2><div class="play">${hol().play}</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // A Life of a Cat (make_cat.py): the title high over the dawn, the game's lines as captions, the game's own title at the end
  'cat-title': `<div class="ctitle"><h2>${catw().title}</h2></div>`,
  ...Object.fromEntries(catw().lines.map((l, i) => ['cat-' + (i + 1), i === 0 ? capLong(l) : cap(l)])),
  'cat-end': `<div class="shade"></div><div class="end"><div class="ru">${catw().others}</div><h1>${catw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
};
// landscape: laid out for 1920x1080, captions low in the frame as in the game
const CSS_WIDE = `
  html,body{margin:0;width:100vw;height:100vh;background:transparent;overflow:hidden}
  body{position:relative;color:#f4efe6;-webkit-font-smoothing:antialiased}
  .cap{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);width:min(1500px,calc(100% - 120px));text-align:center;font-family:'Cormorant Garamond',Georgia,serif;
    font-style:italic;font-size:46px;line-height:1.32;text-shadow:0 2px 18px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.7)}
  .cap.long{font-size:40px;line-height:1.3}
  .sub{font-family:Inter,system-ui,sans-serif;font-style:normal;font-size:19px;letter-spacing:.32em;text-transform:uppercase;color:rgba(244,239,230,.82);margin-bottom:18px}
  .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 30%,rgba(8,9,12,.42) 55%,rgba(8,9,12,.78) 100%)}
  .end{position:absolute;left:0;right:0;bottom:92px;text-align:center;text-shadow:0 2px 20px rgba(0,0,0,.6)}
  .ru{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:38px;color:#e8c27a;letter-spacing:.08em}
  h1{font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:168px;letter-spacing:.04em;line-height:1;margin:6px 0 10px}
  .tag{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:40px}
  .url{font-family:Inter,system-ui,sans-serif;font-weight:500;font-size:30px;letter-spacing:.06em;color:#e8c27a;margin-top:46px}
  .langs{font-family:Inter,system-ui,sans-serif;font-size:17px;letter-spacing:.24em;text-transform:uppercase;color:rgba(244,239,230,.72);margin-top:14px}
  .hshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 45%,rgba(8,9,12,.38) 70%,rgba(8,9,12,.62) 100%)}
  .hol{position:absolute;left:0;right:0;bottom:120px;text-align:center}
  .hol h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:150px;line-height:1;margin:0 0 22px;color:#fff7ea;
    text-shadow:0 0 34px rgba(232,194,122,.45),0 2px 20px rgba(0,0,0,.7)}
  .hol .play{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:56px;line-height:1.2;text-shadow:0 2px 18px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.6)}
  .hol .url{margin-top:26px;text-shadow:0 2px 14px rgba(0,0,0,.8)}
  .ctitle{position:absolute;left:0;right:0;top:15%;text-align:center}
  .ctitle h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:124px;line-height:1;margin:0;color:#fff7ea;
    text-shadow:0 0 30px rgba(0,0,0,.35),0 2px 18px rgba(0,0,0,.6)}
  .end .sub{margin:8px 0 0}
  .off{visibility:hidden}`;
// portrait and square (Reels, Stories, TikTok, Shorts): laid out 1080 wide, the type larger, the lines left to wrap, and everything
// kept clear of the apps' own furniture: the bottom ~quarter (name, caption, sound), the top ~tenth, the buttons down the right
const CSS_TALL = `
  html,body{margin:0;width:100vw;height:100vh;background:transparent;overflow:hidden}
  body{position:relative;color:#f4efe6;-webkit-font-smoothing:antialiased}
  .cap{position:absolute;left:150px;right:150px;bottom:27vh;text-align:center;text-wrap:balance;font-family:'Cormorant Garamond',Georgia,serif;
    font-style:italic;font-size:60px;line-height:1.24;text-shadow:0 2px 22px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.75)}
  .cap.long{font-size:44px;line-height:1.26}
  .sub{font-family:Inter,system-ui,sans-serif;font-style:normal;font-size:22px;letter-spacing:.28em;text-transform:uppercase;color:rgba(244,239,230,.85);margin-bottom:22px;text-wrap:balance}
  .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 28%,rgba(8,9,12,.45) 48%,rgba(8,9,12,.8) 72%,rgba(8,9,12,.86) 100%)}
  .end{position:absolute;left:120px;right:120px;bottom:27vh;text-align:center;text-shadow:0 2px 20px rgba(0,0,0,.6)}
  .ru{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:42px;color:#e8c27a;letter-spacing:.08em}
  h1{font-family:'Cormorant Garamond',Georgia,serif;font-weight:400;font-size:156px;letter-spacing:.04em;line-height:1;margin:8px 0 14px}
  .tag{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:46px;line-height:1.25;text-wrap:balance}
  .url{font-family:Inter,system-ui,sans-serif;font-weight:500;font-size:38px;letter-spacing:.05em;color:#e8c27a;margin-top:52px}
  .langs{font-family:Inter,system-ui,sans-serif;font-size:21px;line-height:1.6;letter-spacing:.2em;text-transform:uppercase;color:rgba(244,239,230,.75);margin-top:16px;text-wrap:balance}
  .hshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 35%,rgba(8,9,12,.45) 55%,rgba(8,9,12,.75) 80%,rgba(8,9,12,.8) 100%)}
  .hol{position:absolute;left:110px;right:110px;bottom:27vh;text-align:center}
  .hol h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:132px;line-height:1.02;margin:0 0 26px;color:#fff7ea;text-wrap:balance;
    text-shadow:0 0 34px rgba(232,194,122,.45),0 2px 20px rgba(0,0,0,.7)}
  .hol .play{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:62px;line-height:1.2;text-wrap:balance;text-shadow:0 2px 20px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.7)}
  .hol .url{margin-top:30px;text-shadow:0 2px 14px rgba(0,0,0,.8)}
  .ctitle{position:absolute;left:90px;right:90px;top:16vh;text-align:center}
  .ctitle h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:118px;line-height:1.05;margin:0;color:#fff7ea;text-wrap:balance;
    text-shadow:0 0 30px rgba(0,0,0,.35),0 2px 18px rgba(0,0,0,.6)}
  .end .sub{margin:10px 0 0}
  .off{visibility:hidden}`;
const TALL = plan.layout === 'portrait' || plan.layout === 'square', CSS = TALL ? CSS_TALL : CSS_WIDE;   // (landscape and scope: the wide layout)

// the layout fitted to the frame: the page is the frame divided by the scale; drawn larger by Chrome for a bigger frame
// (4K), and for a smaller one drawn at 1:1 and scaled down when the trailer is put together
const s = TALL ? plan.width / 1080 : Math.min(plan.width / 1920, plan.height / 1080), vw = Math.round(plan.width / s), vh = Math.round(plan.height / s);
const puppeteer = await loadPuppeteer();
const browser = await launch(puppeteer, WORK, 'cards', { width: vw, height: vh });
const page = await browser.newPage();
await page.setViewport({ width: vw, height: vh, deviceScaleFactor: Math.max(1, s) });
const out = path.join(WORK, 'cards'); fs.mkdirSync(out, { recursive: true });
for (const k of new Set(plan.cards.map(c => c.card))){
  if (!CARDS[k]) throw new Error(`no card called ${k} in cards.mjs`);
  fs.writeFileSync(path.join(plan.site, 'card.html'), `<!doctype html><html lang="${plan.lang || 'en'}"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&family=Inter:wght@400;500&display=block" rel="stylesheet"><style>${CSS}</style></head><body>${TALL ? CARDS[k].replace(/<br>/g, ' ') : CARDS[k]}</body></html>`);   // (portrait: the lines left to wrap)
  await page.goto(`http://127.0.0.1:${plan.port}/card.html?${k}`, { waitUntil: 'load', timeout: 60000 });
  // (each face loaded for the card's own letters: a Cyrillic or Latvian card needs more of the font than the Latin letters it loads by default)
  await page.evaluate(async () => { const t = document.body.textContent; for (const f of ["italic 46px 'Cormorant Garamond'", "italic 600 150px 'Cormorant Garamond'", "400 168px 'Cormorant Garamond'", '500 30px Inter', '17px Inter']) await document.fonts.load(f, t); await document.fonts.ready; });
  const ok = await page.evaluate(() => { const t = document.body.textContent; return document.fonts.check("italic 46px 'Cormorant Garamond'", t) && document.fonts.check("italic 600 150px 'Cormorant Garamond'", t) && document.fonts.check('17px Inter', t); });
  await page.screenshot({ path: path.join(out, k + '.png'), omitBackground: true });
  console.log(`  ${k.padEnd(8)} ${ok ? '' : '(the web fonts did not load: drawn in Georgia / system sans)'}`);
}
await browser.close();
