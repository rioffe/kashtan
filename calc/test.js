/* node calc/test.js : the calculator put through sums, programs and one published result. GPL v3, as b3-34.js */
const { B334, SWEEP } = require('./b3-34.js');
const K = { 0: 0x21, 1: 0x31, 2: 0x41, 3: 0x51, 4: 0x61, 5: 0x71, 6: 0x81, 7: 0x91, 8: 0xa1, 9: 0xb1, '+': 0x28, '-': 0x38, '*': 0x48, '/': 0x58, xy: 0x68, ',': 0x78, '/-/': 0x88, ВП: 0x98, Cx: 0xa8, '↑': 0xb8,
  'С/П': 0x29, БП: 0x39, 'В/О': 0x49, ПП: 0x59, П: 0x69, 'ШГ→': 0x79, ИП: 0x89, 'ШГ←': 0x99, K: 0xa9, F: 0xb9 };
const show = m => [...m.disp].map(v => '0123456789-LCГE '[v & 15] + (v & 16 ? ',' : '')).join('').trim();
let bad = 0;
const t = (name, keys, want, rgd = 10) => { const m = new B334().settle(); m.rgd = rgd; const ks = keys.split(' '); m.tap(...ks.slice(0, 39).map(k => K[k])); m.settle(400000); if (ks.length > 39){ m.tap(...ks.slice(39).map(k => K[k])); }
  const t0 = m.t; m.settle(400000); m.settle(400000); const got = show(m), ok = got === want; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', name, '|', got, ok ? '' : '| wanted ' + want); return (m.t - t0) / 14 * SWEEP / 1000; };
t('5 + 3', '5 ↑ 3 +', '8,'); t('1 : 3', '3 F /', '3,3333333-01'); t('pi', 'F +', '3,1415926'); t('2 to the 10th, as the real one has it', '1 0 ↑ 2 F xy', '1023,9999');
t('ln 2', '2 F 3', '6,9314717-01'); t('tg 45 degrees', '4 5 F 9', '1,', 11); t('sin 100 grads', '1 0 0 F 7', '1,', 12); t('1 : 0', '0 F /', 'EГГ0Г');
t('registers', '4 2 П , Cx ИП ,', '42,'); t('indirect', '1 0 П 7 5 K П 7 Cx ИП ,', '5,');
t('5!', 'F ВП П 0 1 ИП 0 * F ИП 0 2 С/П F /-/ 5 В/О С/П', '120,'); t('subroutine', 'F ВП 2 ПП 0 6 ПП 0 6 С/П F * В/О F /-/ В/О С/П', '16,');
const s = t('grains on the chessboard (R. Vassel, «Наука и жизнь», 1983, No. 5)', 'F ВП ИП 1 2 F xy ИП 5 + П 5 ИП 1 1 + П 1 F ИП 0 0 ИП 5 ИП 2 * С/П F /-/ 6 4 П 0 4 ВП /-/ 8 П 2 В/О С/П', '7,378688  11');
console.log(`      in ${(s / 60).toFixed(1)} min of its time (his took 6.5)`); process.exitCode = bad ? 1 : 0;
