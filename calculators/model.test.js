/* node calculators/model.test.js */
var M = require('./model.js'), assert = require('assert');
function near(a, b, tol, what) { assert(Math.abs(a - b) <= tol, what + ': got ' + a + ', wanted ' + b); }
// Swim: 400 m in 6:00 and 200 m in 2:50 is 190 seconds for 200 m, so 1:35 per 100 m.
near(100 / M.swimSpeed(200, 170, 400, 360), 95, 1e-9, 'swim pace');
near(100 * M.YARD / M.swimSpeed(200, 170, 400, 360), 86.868, 1e-3, 'the same pace per 100 yards');
// Bike: by hand, 40 km/h on the flat, 80 kg, CdA 0.32 is 11.11 x (24.10 + 3.92) / 0.976 = 319 W.
near(M.powerAt(40 / 3.6, 80, 0.32, 0), 319, 1, 'flat power');
near(M.speedAt(M.powerAt(9, 90, 0.3, 0.02), 90, 0.3, 0.02), 9, 1e-6, 'speed and power undo each other');
// A steep climb is nearly all gravity: 300 W, 80 kg, 8% is about 300 x 0.976 / (80 g (0.0798 + 0.005)) = 4.4 m/s before drag.
near(M.speedAt(300, 80, 0.32, 0.08), 4.3, 0.15, 'climbing speed');
var b = { watts: 160, cda: 0.32, dist: 90000 };
assert(M.bikeTime(Object.assign({ mass: 100, climb: 800 }, b)) > M.bikeTime(Object.assign({ mass: 100, climb: 0 }, b)), 'hills cost time');
assert(M.bikeTime(Object.assign({ mass: 90, climb: 800 }, b)) < M.bikeTime(Object.assign({ mass: 100, climb: 800 }, b)), 'lighter is faster');
assert(isFinite(M.bikeTime(Object.assign({ mass: 100, climb: 4000 }, b))), 'a very hilly course still has an answer');
// Six riders posted average power, weight and official bike time from IRONMAN 70.3 Victoria 2018 (Slowtwitch forum).
// With 9 kg of bike and kit, 838 m of climbing and one shared triathlon position, each lands within 5.5 minutes (3.5 on average).
[['2:36:24', 193, 70], ['2:47:33', 214, 97.5], ['2:23:21', 271, 73], ['2:26:21', 229, 68], ['2:17:38', 263, 74], ['2:39:00', 207, 72.6]].forEach(function (r) {
  near(M.bikeTime({ watts: r[1], mass: r[2] + 9, cda: 0.26, climb: 838, dist: 90000 }) / 60, M.parse(r[0]) / 60, 5.5, r[1] + ' W at Victoria');
});
// Run: Riegel, 10 km in 50:00 is a 1:50:19 half.
near(M.riegel(10000, 3000, 21097.5), 6619, 2, 'Riegel');
// Weight: 7.5% extra cost Cureton's men 5.1% of distance, 15% cost 8%. The model should sit between.
near(1 - 100 / M.runAtWeight(100, 100, 107.5), 0.045, 0.007, '7.5% heavier');
near(1 - 100 / M.runAtWeight(100, 100, 115), 0.09, 0.011, '15% heavier');
near(M.runAtWeight(M.runAtWeight(100, 90, 80), 80, 90), 100, 1e-9, 'weight there and back');
// Clock
assert.strictEqual(M.clock(3599.6), '1:00:00'); assert.strictEqual(M.clock(95), '1:35');
assert.strictEqual(M.parse('1:52:30'), 6750); assert.strictEqual(M.parse('6:05'), 365); assert.strictEqual(M.parse('55'), 3300);
['', '6:75', 'abc', '1:2:3:4', '-5', '6:'].forEach(function (t) { assert.strictEqual(M.parse(t), null, t); });
console.log('model: all checks pass');
