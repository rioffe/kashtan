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
// Happy Hanukkah!'s words (make_hanukkah.py --lang): where and when, each night's count, the two spins of the dreidel, the last line and
// the greeting; the game's name as the game gives it in each language
export const HANUKKAHW = {
  en: { hello: 'Happy Hanukkah!', name: 'Kashtan', lines: { riga: 'Rīga, December 1984.', n1: 'Night one. One candle. One cat.', n2: 'Two.', n3: 'Three.',
    n4: 'Night four. Latkes, from the old ladies’ potatoes.', shin: 'Shin. Put one in.', n5: 'Five.', n6: 'Six.', n7: 'Seven.', n8: 'Night eight.',
    gimel: 'Gimel: take it all. Beginner’s luck.', last: 'In May the chestnut lights its candles.<br>In December, we light ours.' } },
  ru: { hello: 'Счастливой Хануки!', name: 'Каштан', lines: { riga: 'Рига, декабрь 1984 года.', n1: 'Первый вечер. Одна свеча. Один кот.', n2: 'Две.', n3: 'Три.',
    n4: 'Четвёртый вечер. Латкес — из картошки с огородов старушек.', shin: 'Шин. Клади монетку.', n5: 'Пять.', n6: 'Шесть.', n7: 'Семь.', n8: 'Восьмой вечер.',
    gimel: 'Гимель: забирай всё. Новичкам везёт.', last: 'В мае каштан зажигает свои свечи.<br>В декабре мы зажигаем свои.' } },
  lv: { hello: 'Priecīgu Hanuku!', name: 'Kastaņa', lines: { riga: 'Rīga, 1984. gada decembris.', n1: 'Pirmais vakars. Viena svece. Viens kaķis.', n2: 'Divas.', n3: 'Trīs.',
    n4: 'Ceturtais vakars. Latkes — no veco kundžu kartupeļiem.', shin: 'Šin. Liec vienu iekšā.', n5: 'Piecas.', n6: 'Sešas.', n7: 'Septiņas.', n8: 'Astotais vakars.',
    gimel: 'Gimel: ņem visu. Iesācējam veicas.', last: 'Maijā kastaņa iededz savas sveces.<br>Decembrī mēs iededzam savējās.' } } };
function hanw(){ return HANUKKAHW[plan.lang] || HANUKKAHW.en; }
// Carnival in Kashtan's words (make_carnival.py --lang): its title and where and when, over the popper's confetti; the end card the greeting
// and the holiday promo's own last line
export const CARNIVALW = {
  en: { title: 'Carnival in Kashtan', when: 'Rīga, 31 December 1984.', hello: 'Merry Christmas and Happy New Year!' },
  ru: { title: 'Карнавал в «Каштане»', when: 'Рига, 31 декабря 1984 года.', hello: 'С Рождеством и Новым годом!' },
  lv: { title: 'Karnevāls „Kastaņā“', when: 'Rīga, 1984. gada 31. decembris.', hello: 'Priecīgus Ziemassvētkus un laimīgu Jauno gadu!' } };
function carw(){ return CARNIVALW[plan.lang] || CARNIVALW.en; }
// Five Blocks Out's words (make_arch.py --lang): its title; each house's style, named as a label under it; the game's own lines about the
// workshop roofs and the tall house's roof; the end card the game's own title
export const ARCHW = {
  en: { title: 'Five Blocks Out', name: 'Kashtan', others: 'Каштан · Kastaņa', styles: { castle: 'Eclecticism · red brick and stone', perp: 'Perpendicular Art Nouveau',
    rom: 'National Romanticism', ecl: 'Eclectic Art Nouveau', bands: 'Art Nouveau · plaster and brick', frame: 'Glazed brick and stucco', yellow: 'Yellow brick', towers: 'Corner towers' },
    more: { church: 'St. Gertrude’s Church', synagogue: 'The Great Choral Synagogue', doors: 'Carved doors and leaded glass', balconies: 'Balconies of stucco and iron', masks: 'Masks, garlands, glazed brick',
      blue: 'Blue glazed brick', tiles: 'Glazed tiles', shops: 'Shop windows', gates: 'Gateways one car wide', yard: 'The yard side', sphinx: 'Sphinxes at the door', lions: 'Lions’ heads and stained glass' },
    works: 'The workshop roofs: tin that boomed under our feet,<br>and the whole city to the horizon.',
    roof: 'Six flights up, through the attic and out by the hatch:<br>all of Rīga from the roof of the tall house on Stabu,<br>and our chestnut over the roofs.' },
  ru: { title: 'На пять кварталов вокруг', name: 'Каштан', others: 'Kashtan · Kastaņa', styles: { castle: 'Эклектика · красный кирпич и камень', perp: 'Перпендикулярный модерн',
    rom: 'Национальный романтизм', ecl: 'Эклектичный модерн', bands: 'Модерн · штукатурка и кирпич', frame: 'Глазурованный кирпич и штукатурка', yellow: 'Жёлтый кирпич', towers: 'Угловые башни' },
    more: { church: 'Церковь Святой Гертруды', synagogue: 'Большая хоральная синагога', doors: 'Резные двери и витражи', balconies: 'Балконы: лепнина и железо', masks: 'Маски, гирлянды, глазурованный кирпич',
      blue: 'Синий глазурованный кирпич', tiles: 'Глазурованная плитка', shops: 'Витрины', gates: 'Ворота на одну машину', yard: 'Со двора', sphinx: 'Сфинксы у дверей', lions: 'Львиные головы и витражи' },
    works: 'Крыши мастерских: жесть гремит под ногами,<br>а вокруг до горизонта — весь город.',
    roof: 'Шесть этажей вверх, через чердак и в люк:<br>с крыши высокого дома на Стабу видна вся Рига,<br>а над крышами — наш каштан.' },
  lv: { title: 'Piecus kvartālus apkārt', name: 'Kastaņa', others: 'Kashtan · Каштан', styles: { castle: 'Eklektisms · sarkanais ķieģelis un akmens', perp: 'Perpendikulārais jūgendstils',
    rom: 'Nacionālais romantisms', ecl: 'Eklektiskais jūgendstils', bands: 'Jūgendstils · apmetums un ķieģelis', frame: 'Glazēts ķieģelis un apmetums', yellow: 'Dzeltenais ķieģelis', towers: 'Stūra torņi' },
    more: { church: 'Svētās Ģertrūdes baznīca', synagogue: 'Lielā horālā sinagoga', doors: 'Grieztas durvis un vitrāžas', balconies: 'Balkoni: ciļņi un dzelzs', masks: 'Maskas, vītnes, glazēts ķieģelis',
      blue: 'Zils glazēts ķieģelis', tiles: 'Glazētas flīzes', shops: 'Skatlogi', gates: 'Vārti vienai mašīnai', yard: 'No pagalma puses', sphinx: 'Sfinksas pie durvīm', lions: 'Lauvu galvas un vitrāžas' },
    works: 'Darbnīcu jumti: skārds dārd zem kājām,<br>un visapkārt līdz apvārsnim — visa pilsēta.',
    roof: 'Sešus stāvus augšup, caur bēniņiem un pa lūku ārā:<br>no augstā nama jumta Stabu ielā redzama visa Rīga,<br>un pār jumtiem — mūsu kastanis.' } };
function archw(){ return ARCHW[plan.lang] || ARCHW.en; }
// the two landmarks' films (make_landmarks.py --film church|synagogue --lang): each its name, what the game knows of it (its source's own
// facts), the synagogue's fate in the trailer's own words, and the game's title at the end
export const LANDW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa',
    church: { title: 'St. Gertrude’s Church', fact: 'Johann Daniel Felsko’s Gothic of 1864–69:<br>red brick and grey stone, 65 metres to the cross.' },
    synagogue: { title: 'The Great Choral Synagogue', fact: 'Built in 1868–71 to Paul von Hardenack’s design,<br>the largest synagogue in Rīga.',
      history: 'On July 4, 1941, during the Nazi occupation,<br>it was burned down.' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa',
    church: { title: 'Церковь Святой Гертруды', fact: 'Готика Иоганна Даниэля Фельско, 1864–69:<br>красный кирпич и серый камень, 65 метров до креста.' },
    synagogue: { title: 'Большая хоральная синагога', fact: 'Построена в 1868–71 годах по проекту Пауля фон Харденака,<br>самая большая синагога Риги.',
      history: '4 июля 1941 года, во время нацистской оккупации,<br>синагогу сожгли.' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан',
    church: { title: 'Svētās Ģertrūdes baznīca', fact: 'Johana Daniela Felsko gotika, 1864.–69. gads:<br>sarkans ķieģelis un pelēks akmens, 65 metri līdz krustam.' },
    synagogue: { title: 'Lielā horālā sinagoga', fact: 'Celta 1868.–71. gadā pēc Paula fon Hardenaka projekta,<br>lielākā sinagoga Rīgā.',
      history: '1941. gada 4. jūlijā, nacistu okupācijas laikā,<br>sinagogu nodedzināja.' } } };
function landw(){ return LANDW[plan.lang] || LANDW.en; }
// Inside the Great Choral Synagogue's words (make_inside.py --lang): its title, the years the hall stood, and the game's own words for it
// as one walks in (what this is), on the women's gallery, at the bimah and before the ark; the end card the landmarks' (the game's title)
export const INSIDEW = {
  en: { over: 'Inside', title: 'The Great Choral Synagogue', when: 'Rīga, 1871–1941',
    note: 'Inside, as it may have been before July 1941.<br>No photograph of the prayer hall survives;<br>this is pieced together from the synagogues of its time.',
    gallery: 'The women’s gallery. From up here they saw it all:<br>the ark, the bimah, the choir.',
    bimah: 'The bimah in the middle of the hall, where the Torah was read aloud.<br>The Choral Synagogue kept it there.',
    ark: 'The ark, and the choir beside it. The synagogue was famous<br>throughout the city for its cantors and its choir.' },
  ru: { over: 'Внутри', title: 'Большая хоральная синагога', when: 'Рига, 1871–1941',
    note: 'Внутри — какой она, может быть, была до июля 1941 года.<br>Ни одной фотографии молельного зала не сохранилось;<br>всё это собрано по синагогам того времени.',
    gallery: 'Женская галерея. Отсюда было видно всё:<br>ковчег, биму, хор.',
    bimah: 'Бима посреди зала, где читали Тору.<br>Хоральная синагога оставила её в центре.',
    ark: 'Ковчег, а рядом с ним — хор. Синагога славилась<br>на весь город своими канторами и хором.' },
  lv: { over: 'Iekšā', title: 'Lielā horālā sinagoga', when: 'Rīga, 1871–1941',
    note: 'Iekšā — tāda, kāda tā varēja būt līdz 1941. gada jūlijam.<br>Neviena lūgšanu zāles fotogrāfija nav saglabājusies;<br>tas viss salikts pēc tā laika sinagogām.',
    gallery: 'Sieviešu galerija. No šejienes varēja redzēt visu:<br>svēto šķirstu, bimu, kori.',
    bimah: 'Bima zāles vidū, kur lasīja Toru.<br>Horālā sinagoga to atstāja centrā.',
    ark: 'Svētais šķirsts un tam blakus koris. Sinagoga bija slavena<br>visā pilsētā ar saviem kantoriem un kori.' } };
// The Great Choral Synagogue, built anew (make_rebuilt.py): its title, what it was built from, and the ark's line as the game has it now (the
// choir on the bimah); the rest of its words are INSIDEW's and the landmarks'
export const REBW = {
  en: { over: 'Built anew', note: 'Built again in the game, after drawings of its front,<br>its side and its back, and a plan of its two floors.',
    ark: 'The ark, in its apse. The synagogue was famous<br>throughout the city for its cantors and its choir.' },
  ru: { over: 'Построена заново', note: 'Построена в игре заново — по чертежам её фасадов<br>и плану двух её этажей.',
    ark: 'Ковчег в апсиде. Синагога славилась<br>на весь город своими канторами и хором.' },
  lv: { over: 'Uzcelta no jauna', note: 'Spēlē uzcelta no jauna — pēc tās fasāžu zīmējumiem<br>un abu stāvu plāna.',
    ark: 'Svētais šķirsts apsīdā. Sinagoga bija slavena<br>visā pilsētā ar saviem kantoriem un kori.' } };
const side = (shade, t) => `<div class="side"><div class="${shade} deep"></div>${t.replaceAll('<br>', ' <br>')}</div>`;
function rebw(){ return REBW[plan.lang] || REBW.en; }
function insw(){ return INSIDEW[plan.lang] || INSIDEW.en; }
// the yard's films (make_yard.py --film gardens|chestnut --lang): the gardens' title (the game's own words for them) and each flower's name
// as a label under it; the chestnut's title (as the game says it from the roof: our chestnut) and the game's own lines about it, a line to
// a shot; the game's title at the end of each
export const YARDW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa', gardens: 'The Old Ladies’ Gardens', chestnut: 'Our Chestnut',
    flowers: { snowdrop: 'Snowdrops', crocus: 'Crocuses', bulbs: 'Tulips and daffodils', apple: 'Apple blossom', lilac: 'Lilac', peony: 'Peonies',
      pansy: 'Pansies', roses: 'Roses and phlox', sun: 'Sunflowers', glad: 'Gladioli, for the first of September', dahlia: 'Dahlias', apples: 'Apples', aster: 'Asters' },
    lines: { road: 'A long gravel road, the garages, the old ladies’ gardens —<br>and at the end of it, to the right, the tree.',
      ink: 'The tree stood bare and black against the snow,<br>like a drawing in ink.', snow: 'Snow on every branch —<br>the whole tree holding its breath until spring.',
      buds: 'Sticky buds split open;<br>the leaves unfolded like small green hands.', candles: 'In May it lit a thousand white candles,<br>and the whole yard smelled of them.',
      ladies: 'Even the old ladies stopped weeding<br>to look up at it.', dawn: 'The tree was loud with birds<br>from dawn until dark.',
      inside: 'So thick with leaves you could hide inside it<br>from the whole world.', eve: 'Summer evenings, the tree breathed<br>and the swifts screamed above it.',
      stars: 'We lay in the grass and counted the stars<br>between the leaves.', gold: 'The leaves went yellow, then rust,<br>then the colour of strong tea.',
      conkers: 'Chestnuts fell like small brown planets,<br>cracking out of their green shells.', fire: 'We made a small fire and roasted chestnuts in the coals.<br>They popped like little cannons.',
      window: 'From my window on the third floor,<br>the tree was the whole world.' },
    rowan: 'The Rowan', roof: 'From the last garage you could reach the rowan.<br>We often climbed up here to pick its berries.',
    year: { flowers: 'Its flowers, late May', green: 'The berries set green in June', orange: 'Orange in August', scarlet: 'Scarlet in September',
      gold: 'October: gold and orange-red', bare: 'November: the leaves gone, the berries left', snow: 'Snow on the berries all winter',
      birds: 'The waxwings took them, a few at a time' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa', gardens: 'Огородики старушек', chestnut: 'Наш каштан',
    flowers: { snowdrop: 'Подснежники', crocus: 'Крокусы', bulbs: 'Тюльпаны и нарциссы', apple: 'Яблоня в цвету', lilac: 'Сирень', peony: 'Пионы',
      pansy: 'Анютины глазки', roses: 'Розы и флоксы', sun: 'Подсолнухи', glad: 'Гладиолусы — к первому сентября', dahlia: 'Георгины', apples: 'Яблоки', aster: 'Астры' },
    lines: { road: 'Длинная гравийная дорога, гаражи, огородики старушек —<br>а в самом конце, справа, — дерево.',
      ink: 'Дерево стояло голое и чёрное на фоне снега,<br>как рисунок тушью.', snow: 'Снег на каждой ветке —<br>всё дерево затаило дыхание до весны.',
      buds: 'Липкие почки лопались, и листья раскрывались,<br>как маленькие зелёные ладошки.', candles: 'В мае оно зажигало тысячу белых свечей,<br>и ими пах весь двор.',
      ladies: 'Даже старушки бросали полоть грядки,<br>чтобы на него посмотреть.', dawn: 'С рассвета до темноты<br>дерево звенело птицами.',
      inside: 'Листва такая густая, что в ней можно было<br>спрятаться от всего мира.', eve: 'Летними вечерами дерево дышало,<br>а над ним визжали стрижи.',
      stars: 'Мы лежали в траве и считали звёзды<br>между листьями.', gold: 'Листья желтели, потом ржавели,<br>потом становились цвета крепкого чая.',
      conkers: 'Каштаны падали, как маленькие коричневые планеты,<br>вылупляясь из зелёных колючих скорлупок.', fire: 'Мы разводили костерок и пекли каштаны в углях.<br>Они стреляли, как маленькие пушки.',
      window: 'Из моего окна на третьем этаже<br>дерево было целым миром.' },
    rowan: 'Рябина', roof: 'С последнего гаража можно было дотянуться до рябины.<br>Мы часто залезали сюда за её ягодами.',
    year: { flowers: 'Цветёт в конце мая', green: 'В июне ягоды завязываются зелёными', orange: 'В августе — оранжевые', scarlet: 'В сентябре — алые',
      gold: 'Октябрь: золото и багрянец', bare: 'Ноябрь: листья облетели, ягоды остались', snow: 'Всю зиму — снег на ягодах',
      birds: 'Свиристели склёвывали их понемногу' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан', gardens: 'Vecenīšu dārziņi', chestnut: 'Mūsu kastanis',
    flowers: { snowdrop: 'Sniegpulkstenītes', crocus: 'Krokusi', bulbs: 'Tulpes un narcises', apple: 'Ābeles ziedos', lilac: 'Ceriņi', peony: 'Peonijas',
      pansy: 'Atraitnītes', roses: 'Rozes un floksi', sun: 'Saulgriezes', glad: 'Gladiolas — pirmajam septembrim', dahlia: 'Jorģīnes', apples: 'Āboli', aster: 'Asteres' },
    lines: { road: 'Garš grants ceļš, garāžas, vecenīšu dārziņi —<br>un pašā galā, pa labi, — koks.',
      ink: 'Koks stāvēja kails un melns pret sniegu<br>kā tušas zīmējums.', snow: 'Sniegs uz katra zara —<br>viss koks aizturējis elpu līdz pavasarim.',
      buds: 'Lipīgie pumpuri pārplīsa, un lapas atvērās<br>kā mazas zaļas plaukstiņas.', candles: 'Maijā tas iededza tūkstoš baltu sveču,<br>un ar tām smaržoja viss pagalms.',
      ladies: 'Pat vecenītes pārtrauca ravēt dobes,<br>lai paskatītos uz to.', dawn: 'No rītausmas līdz tumsai<br>koks skanēja no putniem.',
      inside: 'Lapotne tik bieza, ka tajā varēja paslēpties<br>no visas pasaules.', eve: 'Vasaras vakaros koks elpoja,<br>un virs tā spiedza svīres.',
      stars: 'Mēs gulējām zālē un skaitījām zvaigznes<br>starp lapām.', gold: 'Lapas kļuva dzeltenas, tad rūsganas,<br>tad stipras tējas krāsā.',
      conkers: 'Kastaņi krita kā mazas brūnas planētas,<br>izlauzdamies no zaļajām čaulām.', fire: 'Mēs sakūrām mazu ugunskuru un cepām kastaņus oglēs.<br>Tie sprāga kā mazi lielgabali.',
      window: 'No mana loga trešajā stāvā<br>koks bija visa pasaule.' },
    rowan: 'Pīlādzis', roof: 'No pēdējās garāžas varēja aizsniegt pīlādzi.<br>Mēs bieži kāpām šeit augšā plūkt tā ogas.',
    year: { flowers: 'Zied maija beigās', green: 'Jūnijā ogas iesienas zaļas', orange: 'Augustā — oranžas', scarlet: 'Septembrī — koši sarkanas',
      gold: 'Oktobris: zelts un sārtums', bare: 'Novembris: lapas nobirušas, ogas palikušas', snow: 'Visu ziemu sniegs uz ogām',
      birds: 'Zīdastes tās knābāja pa dažām' } } };
function yardw(){ return YARDW[plan.lang] || YARDW.en; }
// A Year on the Orlyonok (make_bike.py): the title high over the bike by our door, the game's own lines about it, its title at the end
export const BIKEW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa', title: 'A Year on the Orlyonok',
    lines: { own: 'My own Orlyonok. The year I turned twelve,<br>my parents finally bought me one.', limit: 'That’s as far as I was allowed to go:<br>five blocks from home, no further.',
      lean: 'I leaned my bike against the chestnut.' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa', title: 'Год на «Орлёнке»',
    lines: { own: 'Мой собственный «Орлёнок». В двенадцать лет<br>родители наконец купили мне его.', limit: 'Дальше мне было нельзя:<br>не дальше пяти кварталов от дома.',
      lean: 'Я прислонил велосипед к каштану.' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан', title: 'Gads ar «Orļonoku»',
    lines: { own: 'Mans paša «Orļonoks». Kad man palika divpadsmit,<br>vecāki beidzot man to nopirka.', limit: 'Tālāk man nebija ļauts:<br>ne tālāk par pieciem kvartāliem no mājām.',
      lean: 'Es atbalstīju riteni pret kastaņu.' } } };
function bikew(){ return BIKEW[plan.lang] || BIKEW.en; }
// My Room (make_room.py): its title over the room from the doors; the treasures named as labels; the game's own lines about the window, the
// notebook, the Ferrari, the Zenit, Dad's chess set and the tree; the game's own title at the end
export const ROOMW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa', title: 'My Room',
    labels: { cactus: 'The Easter cactus on the sill', book: 'V. A. Uspensky · The Post Machine', fig: 'Young Bather · porcelain, the sixties',
      map: 'The political map of the world · Rīga', conkers: 'Three conkers on the sill', calc: 'Elektronika B3-34' },
    lines: { open: 'The window swung out over the yard,<br>and the tree came in with the air.', note: 'Some evenings I wrote poems to it<br>in a school notebook.',
      car: 'My Formula 1: the Ferrari of 1984,<br>built from Salvo bricks.', summer: 'I would sit here for hours,<br>and the tree would sit there with me.',
      shelf: 'My Zenit-3M, on the shelf among the books.', chess: 'Dad’s chess set, the pieces set up for a game.',
      winter: 'From my window on the third floor,<br>the tree was the whole world.' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa', title: 'Моя комната',
    labels: { cactus: 'Пасхальный кактус на подоконнике', book: 'В. А. Успенский · «Машина Поста»', fig: '«Купальщица» · фарфор, шестидесятые',
      map: 'Политическая карта мира · Рига', conkers: 'Три каштана на подоконнике', calc: '«Электроника Б3-34»' },
    lines: { open: 'Окно распахнулось над двором,<br>и вместе с воздухом в комнату вошло дерево.', note: 'Иногда по вечерам я писал ему стихи<br>в школьной тетради.',
      car: 'Моя «Формула-1» — «Феррари» 1984 года<br>из кубиков Salvo.', summer: 'Я мог сидеть здесь часами,<br>и дерево было там, со мной.',
      shelf: 'Мой «Зенит-3М» на полке среди книг.', chess: 'Папины шахматы: фигуры расставлены для партии.',
      winter: 'Из моего окна на третьем этаже<br>дерево было целым миром.' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан', title: 'Mana istaba',
    labels: { cactus: 'Lieldienu kaktuss uz palodzes', book: 'V. A. Uspenskis · «Posta mašīna»', fig: '«Peldētāja» · porcelāns, sešdesmitie',
      map: 'Pasaules politiskā karte · Rīga', conkers: 'Trīs kastaņi uz palodzes', calc: '«Elektronika B3-34»' },
    lines: { open: 'Logs atvērās pāri pagalmam,<br>un kopā ar gaisu istabā ienāca koks.', note: 'Dažos vakaros es tam rakstīju dzejoļus<br>skolas burtnīcā.',
      car: 'Mana Formula 1 — 1984. gada Ferrari<br>no Salvo kluciem.', summer: 'Es te varēju sēdēt stundām,<br>un koks bija tur, kopā ar mani.',
      shelf: 'Mans Zenit-3M plauktā starp grāmatām.', chess: 'Tēta šahs: figūras saliktas spēlei.',
      winter: 'No mana loga trešajā stāvā<br>koks bija visa pasaule.' } } };
function roomw(){ return ROOMW[plan.lang] || ROOMW.en; }
// Watch the Birdie! (make_photo.py): its title over my Zenit on the shelf; the film's own lines and the game's own (the Zenit's, about B
// and about the shake; the album's in the morning); the game's own title at the end. A line over the finder goes above its frame, as the
// game's captions do
export const PHOTOW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa', title: 'Watch the Birdie!',
    lines: { cat: 'The cat would not wait.', bad: 'Not every frame came out.', dark: 'That night Dad and I made my room a darkroom.',
      b: 'On B the shutter stays open for as long as I hold the release down.<br>In my hands it would shake; rested on something, it would not.',
      shake: 'That long, and held in my hands: it would come out shaken.',
      morning: 'In the morning the prints had dried, and I put them in my album,<br>on the shelf under the Zenit.' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa', title: 'Сейчас вылетит птичка!',
    lines: { cat: 'Кот ждать не стал.', bad: 'Не каждый кадр получился.', dark: 'В ту ночь мы с папой превратили мою комнату<br>в фотолабораторию.',
      b: 'На «B» затвор открыт, пока я держу спуск.<br>В руках снимок смажется; с упора — нет.',
      shake: 'Так долго, да ещё с рук: смажется.',
      morning: 'Наутро отпечатки высохли, и я вставил их в альбом —<br>он на полке, под «Зенитом».' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан', title: 'Tūlīt izlidos putniņš!',
    lines: { cat: 'Kaķis negaidīja.', bad: 'Ne katrs kadrs izdevās.', dark: 'Tajā naktī mēs ar tēti pārvērtām manu istabu<br>par fotolaboratoriju.',
      b: 'Uz «B» slēdzis ir atvērts, kamēr turu nospiestu slēdža pogu.<br>Rokās uzņēmums izplūdīs; ar atbalstu — nē.',
      shake: 'Tik ilgi, turklāt no rokām: izplūdīs.',
      morning: 'No rīta fotogrāfijas bija izžuvušas, un es tās ieliku albumā —<br>tas ir plauktā zem Zenit.' } } };
function photow(){ return PHOTOW[plan.lang] || PHOTOW.en; }
// The Four Seasons (make_seasons.py): its title over the chestnut in flower, each season's name as it begins, the game's own title at the end
export const SEASONSW = {
  en: { name: 'Kashtan', others: 'Каштан · Kastaņa', title: 'The Four Seasons', credit: 'Music: Antonio Vivaldi, The Four Seasons · from the Mutopia Project’s editions, CC BY-SA 3.0', seasons: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' } },
  ru: { name: 'Каштан', others: 'Kashtan · Kastaņa', title: 'Времена года', credit: 'Музыка: Антонио Вивальди, «Времена года» · по изданиям Mutopia Project, CC BY-SA 3.0', seasons: { spring: 'Весна', summer: 'Лето', autumn: 'Осень', winter: 'Зима' } },
  lv: { name: 'Kastaņa', others: 'Kashtan · Каштан', title: 'Gadalaiki', credit: 'Mūzika: Antonio Vivaldi, «Gadalaiki» · pēc Mutopia Project izdevumiem, CC BY-SA 3.0', seasons: { spring: 'Pavasaris', summer: 'Vasara', autumn: 'Rudens', winter: 'Ziema' } } };
function seasonsw(){ return SEASONSW[plan.lang] || SEASONSW.en; }
// the symphony's movements (make_symphony.py --video): each one's number, its kind and its name
export const SYMW = [['I', 'Andante · Allegro', 'The Yard'], ['II', 'Pastorale', 'The Old Ladies’ Gardens'], ['III', 'Scherzo · Trio', 'The Cat · My Room'],
  ['IV', 'Lament', 'The Great Choral Synagogue'], ['V', 'Elegy', 'The Rowan'], ['VI', 'Finale', 'Our Chestnut']];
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
  // Happy Hanukkah! (make_hanukkah.py): a line for each night, the greeting at the end
  ...Object.fromEntries(Object.entries(hanw().lines).map(([k, t]) => ['hn-' + k, '<div class="lowshade"></div>' + cap(t)])),
  'hn-end': `<div class="hshade"></div><div class="hol"><h2>${hanw().hello}</h2><div class="play">${hanw().name}</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // Carnival in Kashtan (make_carnival.py): the title and the date over the confetti; at the end the greeting, then (a second card laid
  // out alike, coming in after it) the promo's line and the address
  'cv-title': `<div class="tshade"></div><div class="ctitle"><h2>${carw().title}</h2><div class="when">${carw().when}</div></div>`,
  'cv-end': `<div class="hshade"></div><div class="hol"><h2 class="cvh">${carw().hello}</h2><div class="play off">${hol().play}</div><div class="url off">rioffe.github.io/kashtan</div></div>`,
  'cv-play': `<div class="hol"><h2 class="cvh off">${carw().hello}</h2><div class="play">${hol().play}</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // A Life of a Cat (make_cat.py): the title high over the dawn, the game's lines as captions, the game's own title at the end
  'cat-title': `<div class="ctitle"><h2>${catw().title}</h2></div>`,
  ...Object.fromEntries(catw().lines.map((l, i) => ['cat-' + (i + 1), i === 0 ? capLong(l) : cap(l)])),
  'cat-end': `<div class="shade"></div><div class="end"><div class="ru">${catw().others}</div><h1>${catw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // Five Blocks Out (make_arch.py): the title over the gateway, each style's name as a label, the game's lines, the game's own title at the end
  'arch-title': `<div class="ctitle"><h2>${archw().title}</h2></div>`,
  ...Object.fromEntries(Object.entries({ ...archw().styles, ...archw().more }).map(([k, t]) => ['arch-' + k, `<div class="lblshade"></div><div class="lbl"><span>${t}</span></div>`])),
  'arch-works': '<div class="lowshade"></div>' + cap(archw().works), 'arch-roof': capLong(archw().roof),   // (the workshops' over the gardens in flower: a shade under it to read it by)
  'arch-end': `<div class="shade"></div><div class="end"><div class="ru">${archw().others}</div><h1>${archw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // its options (make_arch.py --options): each kind's name on a dark card before its five houses, and each house's number over it
  ...Object.fromEntries(Object.entries(archw().styles).flatMap(([k, t], i, all) => [['ao-' + k, `<div class="aoT">${i ? '' : `<div class="aoH">${archw().title} · five houses of each kind, to choose from</div>`}<div class="sub">${i + 1} / ${all.length}</div><h2>${t}</h2></div>`],
    ...[1, 2, 3, 4, 5].map(n => ['ao-' + k + '-' + n, `<div class="aoN"><b>Option ${n}</b><span>${t}</span></div>`])])),
  // the landmarks' films (make_landmarks.py): the name high over the first shot, the facts, the synagogue's fate, the game's own title
  ...Object.fromEntries(['church', 'synagogue'].flatMap(k => [[k + '-title', `<div class="ctitle"><h2>${landw()[k].title}</h2></div>`], [k + '-fact', cap(landw()[k].fact)]])),
  'synagogue-history': cap(landw().synagogue.history),
  // Inside the Great Choral Synagogue (make_inside.py): its title high over the doors, the game's words as one walks in and at the
  // gallery, the bimah and the ark, the landmarks' end card
  'in-title': `<div class="tshade"></div><div class="ctitle"><div class="sub">${insw().over}</div><h2>${insw().title}</h2><div class="when">${insw().when}</div></div>`,
  'in-note': '<div class="lowshade"></div>' + capLong(insw().note),
  ...Object.fromEntries(['gallery', 'bimah', 'ark'].map(k => ['in-' + k, '<div class="lowshade"></div>' + cap(insw()[k])])),
  // (built anew: a deeper shade under all its words, which lie over sunlit stone, white marble and lit glass)
  // (over the whole front, the words stand beside it: .side, a column on the right in the wide layout; in the tall one they are where they always are)
  'rb-title': side('tshade', `<div class="ctitle"><div class="sub">${rebw().over}</div><h2>${insw().title}</h2><div class="when">${insw().when}</div></div>`),
  'rb-note': side('lowshade', cap(rebw().note)), 'rb-history': side('lowshade', cap(landw().synagogue.history)),
  'rb-end': side('shade', `<div class="end"><div class="ru">${landw().others}</div><h1>${landw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`),
  'rb-inside': '<div class="lowshade deep"></div>' + capLong(insw().note),
  ...Object.fromEntries([['ark', rebw().ark], ['gallery', insw().gallery], ['bimah', insw().bimah]].map(([k, t]) => ['rb-' + k, '<div class="lowshade deep"></div>' + cap(t)])),
  'landmark-end': `<div class="shade"></div><div class="end"><div class="ru">${landw().others}</div><h1>${landw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // the yard's films (make_yard.py): the title high over the first shot, each flower's name as a label, the game's lines about the tree, the
  // game's own title at the end
  'gardens-title': `<div class="ctitle"><h2>${yardw().gardens}</h2></div>`, 'chestnut-title': `<div class="ctitle"><h2>${yardw().chestnut}</h2></div>`,
  'rowan-title': `<div class="ctitle"><h2>${yardw().rowan}</h2></div>`,
  ...Object.fromEntries(Object.entries(yardw().flowers).map(([k, t]) => ['gd-l-' + k, `<div class="lbl"><span>${t}</span></div>`])),
  ...Object.fromEntries(Object.entries(yardw().lines).map(([k, t]) => ['k-l-' + k, cap(t)])),
  ...Object.fromEntries(Object.entries(yardw().year).map(([k, t]) => ['rw-l-' + k, `<div class="lbl"><span>${t}</span></div>`])), 'rw-l-roof': cap(yardw().roof),
  'yard-end': `<div class="shade"></div><div class="end"><div class="ru">${yardw().others}</div><h1>${yardw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // A Year on the Orlyonok (make_bike.py): the title over the bike by the door, the game's lines, the game's own title at the end
  'bike-title': `<div class="ctitle"><h2>${bikew().title}</h2></div>`,
  ...Object.fromEntries(Object.entries(bikew().lines).map(([k, t]) => ['bike-l-' + k, cap(t)])),
  'bike-end': `<div class="shade"></div><div class="end"><div class="ru">${bikew().others}</div><h1>${bikew().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // My Room (make_room.py): the title over the room from the doors, the treasures' labels, the game's lines, the game's own title at the end
  'room-title': `<div class="ctitle"><h2>${roomw().title}</h2></div>`,
  // (a shade under each: they lie over white paper, the white sill, the leaves)
  ...Object.fromEntries(Object.entries(roomw().labels).map(([k, t]) => ['room-l-' + k, `<div class="lowshade"></div><div class="lbl"><span>${t}</span></div>`])),
  ...Object.fromEntries(Object.entries(roomw().lines).map(([k, t]) => ['room-' + k, '<div class="lowshade"></div>' + cap(t)])),
  // Watch the Birdie! (make_photo.py): the title over my Zenit on the shelf; the lines over the finder above its frame, the others low; the
  // game's own title at the end
  'photo-title': `<div class="ctitle"><h2>${photow().title}</h2></div>`,
  ...Object.fromEntries(['cat', 'b', 'shake'].map(k => ['photo-' + k, `<div class="cap top">${photow().lines[k]}</div>`])),
  ...Object.fromEntries(['bad', 'dark', 'morning'].map(k => ['photo-' + k, '<div class="lowshade"></div>' + cap(photow().lines[k])])),
  'photo-end': `<div class="shade"></div><div class="end"><div class="ru">${photow().others}</div><h1>${photow().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  'room-end': `<div class="shade"></div><div class="end"><div class="ru">${roomw().others}</div><h1>${roomw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
  // The Four Seasons (make_seasons.py): the title over the chestnut in flower, each season's name, the game's own title at the end
  'fs-title': `<div class="ctitle"><h2>${seasonsw().title}</h2></div>`,
  ...Object.fromEntries(Object.entries(seasonsw().seasons).map(([k, t]) => ['fs-' + k, `<div class="lowshade"></div><div class="lbl"><span>${t}</span></div>`])),
  'fs-end': `<div class="shade"></div><div class="end"><div class="ru">${seasonsw().others}</div><h1>${seasonsw().name}</h1><div class="sub">Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div><div class="credit">${seasonsw().credit}</div></div>`,   // (the music's credit, as its licence asks)
  // the symphony's film (make_symphony.py --video): its title over the first shot, each movement's name (a label over its first shot, or a
  // dark card of its own in the silence before it), the game's own title at the end. In English: the symphony has no words to translate
  'sym-title': `<div class="ctitle"><div class="sub">Symphony in D major</div><h2>Kashtan</h2></div>`,
  ...Object.fromEntries(SYMW.flatMap(([n, kind, name], i) => [['sym-l-' + (i + 1), `<div class="lowshade"></div><div class="lbl"><span>${n} · ${name}</span></div>`],
    ['sym-m-' + (i + 1), `<div class="aoT"><div class="sub">${n} · ${kind}</div><h2>${name}</h2></div>`]])),
  'sym-end': `<div class="shade"></div><div class="end"><div class="ru">Каштан · Kastaņa</div><h1>Kashtan</h1><div class="sub">Symphony in D major · Engelsa iela 78 · Rīga · 1984</div><div class="url">rioffe.github.io/kashtan</div></div>`,
};
// landscape: laid out for 1920x1080, captions low in the frame as in the game
const CSS_WIDE = `
  html,body{margin:0;width:100vw;height:100vh;background:transparent;overflow:hidden}
  body{position:relative;color:#f4efe6;-webkit-font-smoothing:antialiased}
  .cap{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);width:min(1500px,calc(100% - 120px));text-align:center;font-family:'Cormorant Garamond',Georgia,serif;
    font-style:italic;font-size:46px;line-height:1.32;text-shadow:0 2px 18px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.7)}
  .cap.long{font-size:40px;line-height:1.3}
  .cap.top{top:24px;bottom:auto;font-size:38px;line-height:1.3}
  .sub{font-family:Inter,system-ui,sans-serif;font-style:normal;font-size:19px;letter-spacing:.32em;text-transform:uppercase;color:rgba(244,239,230,.82);margin-bottom:18px}
  .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 30%,rgba(8,9,12,.42) 55%,rgba(8,9,12,.78) 100%)}
  .lowshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 52%,rgba(8,9,12,.3) 68%,rgba(8,9,12,.5) 100%)}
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
  .hol h2.cvh{font-size:128px;line-height:1.04;text-wrap:balance;max-width:1500px;margin-left:auto;margin-right:auto}
  .hol .url{margin-top:26px;text-shadow:0 2px 14px rgba(0,0,0,.8)}
  .ctitle{position:absolute;left:0;right:0;top:15%;text-align:center}
  .ctitle h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:124px;line-height:1;margin:0;color:#fff7ea;
    text-shadow:0 0 30px rgba(0,0,0,.35),0 2px 18px rgba(0,0,0,.6)}
  .ctitle .when{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:46px;line-height:1.2;margin-top:16px;color:#f4efe6;text-shadow:0 2px 16px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.6)}
  .tshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,.62) 0%,rgba(8,9,12,.4) 26%,rgba(8,9,12,0) 48%)}
  .tshade.deep{background:linear-gradient(to bottom,rgba(8,9,12,.78) 0%,rgba(8,9,12,.66) 34%,rgba(8,9,12,0) 62%)}
  .lowshade.deep{background:linear-gradient(to bottom,rgba(8,9,12,0) 50%,rgba(8,9,12,.62) 74%,rgba(8,9,12,.78) 100%)}
  .side>.tshade,.side>.lowshade,.side>.shade{background:radial-gradient(ellipse 37% 64% at 82% 50%,rgba(8,9,12,.74) 0%,rgba(8,9,12,.68) 35%,rgba(8,9,12,.42) 62%,rgba(8,9,12,.14) 85%,rgba(8,9,12,0) 100%)}
  .side>.cap,.side>.ctitle,.side>.end{left:65%;right:3%;width:auto;top:50%;bottom:auto;transform:translateY(-50%);text-align:center;text-wrap:balance}
  .side br{display:none}
  .side>.ctitle h2{font-size:112px;line-height:1.02}
  .side h1{font-size:136px}
  .side .end .sub,.side>.end .sub{font-size:17px;letter-spacing:.2em}
  .end .sub{margin:8px 0 0}
  .credit{font-family:Inter,system-ui,sans-serif;font-size:17px;letter-spacing:.04em;color:rgba(244,239,230,.72);margin-top:22px}
  .lbl{position:absolute;left:110px;bottom:104px;font-family:Inter,system-ui,sans-serif;font-weight:500;font-size:26px;letter-spacing:.24em;text-transform:uppercase;
    color:#f4efe6;text-shadow:0 1px 12px rgba(0,0,0,.85),0 0 2px rgba(0,0,0,.6)}
  .lbl span{display:inline-block;padding-top:14px;border-top:2px solid rgba(232,194,122,.85)}
  .lblshade{position:absolute;left:0;bottom:0;width:1250px;height:420px;background:radial-gradient(ellipse 100% 100% at 22% 78%,rgba(8,8,12,.62),rgba(8,8,12,.4) 38%,rgba(8,8,12,0) 72%)}   /* (Five Blocks Out's labels stand on pale stone and stucco) */
  .aoT{position:absolute;inset:0;background:#0d0e11;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
  .aoT h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:104px;line-height:1.05;margin:0 80px;color:#fff7ea}
  .aoT .sub{color:#e8c27a;margin-bottom:26px}
  .aoH{position:absolute;top:150px;left:0;right:0;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:44px;color:rgba(244,239,230,.8)}
  .aoN{position:absolute;left:96px;top:78px;color:#fff7ea;text-shadow:0 2px 16px rgba(0,0,0,.85),0 0 3px rgba(0,0,0,.7)}
  .aoN b{display:block;font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:96px;line-height:1}
  .aoN span{display:inline-block;margin-top:14px;padding-top:12px;border-top:2px solid rgba(232,194,122,.9);font-family:Inter,system-ui,sans-serif;font-weight:500;
    font-size:24px;letter-spacing:.24em;text-transform:uppercase}
  .off{visibility:hidden}`;
// portrait and square (Reels, Stories, TikTok, Shorts): laid out 1080 wide, the type larger, the lines left to wrap, and everything
// kept clear of the apps' own furniture: the bottom ~quarter (name, caption, sound), the top ~tenth, the buttons down the right
const CSS_TALL = `
  html,body{margin:0;width:100vw;height:100vh;background:transparent;overflow:hidden}
  body{position:relative;color:#f4efe6;-webkit-font-smoothing:antialiased}
  .cap{position:absolute;left:150px;right:150px;bottom:27vh;text-align:center;text-wrap:balance;font-family:'Cormorant Garamond',Georgia,serif;
    font-style:italic;font-size:60px;line-height:1.24;text-shadow:0 2px 22px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.75)}
  .cap.long{font-size:44px;line-height:1.26}
  .cap.top{top:11vh;bottom:auto;font-size:50px}
  .sub{font-family:Inter,system-ui,sans-serif;font-style:normal;font-size:22px;letter-spacing:.28em;text-transform:uppercase;color:rgba(244,239,230,.85);margin-bottom:22px;text-wrap:balance}
  .shade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 28%,rgba(8,9,12,.45) 48%,rgba(8,9,12,.8) 72%,rgba(8,9,12,.86) 100%)}
  .lowshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,0) 52%,rgba(8,9,12,.3) 68%,rgba(8,9,12,.5) 100%)}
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
  .hol h2.cvh{font-size:112px}
  .hol .url{margin-top:30px;text-shadow:0 2px 14px rgba(0,0,0,.8)}
  .ctitle{position:absolute;left:90px;right:90px;top:16vh;text-align:center}
  .ctitle h2{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-weight:600;font-size:118px;line-height:1.05;margin:0;color:#fff7ea;text-wrap:balance;
    text-shadow:0 0 30px rgba(0,0,0,.35),0 2px 18px rgba(0,0,0,.6)}
  .ctitle .when{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:54px;line-height:1.2;margin-top:18px;color:#f4efe6;text-wrap:balance;text-shadow:0 2px 18px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.7)}
  .tshade{position:absolute;inset:0;background:linear-gradient(to bottom,rgba(8,9,12,.62) 0%,rgba(8,9,12,.4) 26%,rgba(8,9,12,0) 48%)}
  .tshade.deep{background:linear-gradient(to bottom,rgba(8,9,12,.78) 0%,rgba(8,9,12,.66) 34%,rgba(8,9,12,0) 62%)}
  .lowshade.deep{background:linear-gradient(to bottom,rgba(8,9,12,0) 50%,rgba(8,9,12,.62) 74%,rgba(8,9,12,.78) 100%)}
  .end .sub{margin:10px 0 0}
  .credit{font-family:Inter,system-ui,sans-serif;font-size:22px;line-height:1.4;letter-spacing:.03em;color:rgba(244,239,230,.72);margin-top:26px}
  .lbl{position:absolute;left:110px;right:110px;bottom:28vh;text-align:center;font-family:Inter,system-ui,sans-serif;font-weight:500;font-size:28px;line-height:1.5;letter-spacing:.22em;
    text-transform:uppercase;color:#f4efe6;text-wrap:balance;text-shadow:0 1px 14px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.7)}
  .lblshade{position:absolute;left:0;right:0;bottom:20vh;height:22vh;background:radial-gradient(ellipse 60% 50% at 50% 50%,rgba(8,8,12,.5),rgba(8,8,12,0))}
  .lbl span{display:inline-block;padding-top:16px;border-top:2px solid rgba(232,194,122,.85)}
  .off{visibility:hidden}`;
// portrait (1080x1920): the words at the foot halfway down from where the square frame has them to the bottom, into the
// apps' caption band but off the picture's middle, which is where a tall frame keeps what it shows
const CSS_PORTRAIT = `
  .cap,.end,.hol{bottom:13.5vh}
  .lbl{bottom:14vh}`;
const TALL = plan.layout === 'portrait' || plan.layout === 'square',
  CSS = TALL ? CSS_TALL + (plan.layout === 'portrait' ? CSS_PORTRAIT : '') : CSS_WIDE;   // (landscape and scope: the wide layout)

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
