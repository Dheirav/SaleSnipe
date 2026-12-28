const { test } = require('node:test');
const assert = require('node:assert');
const { identify, isEarbuds } = require('../src/backend/matching');

const key = (title) => identify(title)?.key ?? null;

test('the same model matches across the two stores wording', () => {
  assert.equal(
    key('boAt Airdopes Prime 513 ANC,65H Battery,(~32dB) ANC,Multi Connect'),
    key('boAt Airdopes Prime 513 ANC TWS Earbuds | 32dB ANC | 65H Battery'),
  );
  assert.equal(
    key('boAt Airdopes ProClip OWS Earbuds,Air Conduction Tech'),
    key('boAt Airdopes ProClip Open-Ear TWS Earbuds | Air Conduction'),
  );
});

test('different variants stay apart', () => {
  assert.notEqual(key('boAt Airdopes Alpha,35H Battery'), key('boAt Airdopes Alpha Gen 2, 13mm Drivers'));
  assert.notEqual(key('boAt Airdopes 311 Pro w/ 50 HRS'), key('boAt Airdopes Plus 311, 50H Battery'));
  assert.notEqual(key('boAt Airdopes 161, Adv 4Mic'), key('boAt Airdopes 161/163,ASAP Charge'));
  assert.notEqual(key('OnePlus Nord Buds 3 Truly Wireless'), key('OnePlus Nord Buds 3r Truly Wireless'));
});

test('variants the stores write in brackets or after the model stay apart', () => {
  const alt = key('Noise Alt Buds TWS Earbuds | 11mm Driver');
  assert.notEqual(key('Noise Alt Buds (S) TWS Earbuds | 11mm Driver'), alt);
  assert.notEqual(key('Noise Alt Buds Open Truly Wireless Earbuds'), alt);
  assert.equal(key('JBL Wave Beam TWS, 32Hr Playtime'), 'jbl wave beam');
  assert.equal(key('SONY WF-C700N/BZ IN Bluetooth'), key('Sony WF-C700N Wireless Earbuds'));
  assert.notEqual(key('SONY WF-C710N Noise Cancellation Earbuds'), key('SONY WF-C710NSA Noise Cancellation Earbuds'));
});

test('neckbands sold as buds are not earbuds', () => {
  assert.equal(isEarbuds('realme Buds Wireless 3 Neo with 13.4mm Driver'), false);
});

test('headphones sold under an earbud name are left out', () => {
  assert.equal(isEarbuds('Noise Master Buds Max Wireless Headphones - Sound by BOSE'), false);
  assert.equal(isEarbuds('Noise Master Buds Max, Sound by BOSE, 60 Hr Playtime'), false);
});

test('spelling slips and doubled brand names do not split a model', () => {
  assert.equal(key('Bose QuiteComfort Ultra Earbuds'), key('Bose QuietComfort Ultra Earbuds'));
  assert.equal(key('CMF by Nothing Buds Pro'), key('CMF Buds Pro'));
  assert.equal(key('Samsung Samsung Galaxy Buds3 FE'), key('Samsung Galaxy Buds3 FE'));
});

test('vague or unknown titles are left unidentified', () => {
  assert.equal(key('boAt Airdopes Wireless Earbuds'), null);
  assert.equal(key('Generic TWS Earbuds 40H'), null);
});

test('accessories are not earbuds', () => {
  assert.equal(isEarbuds('Replacement Ear Pads for Boat Airdopes 500 ANC'), false);
  assert.equal(isEarbuds('Silicone Case Cover for boAt Airdopes 141'), false);
  assert.equal(isEarbuds('boAt Rockerz 255 Neckband'), false);
  assert.equal(isEarbuds('boAt Airdopes 141 with charging case'), true);
});

test('a repeated brand prefix and a bare colour do not split a model', () => {
  assert.equal(key('ZEBRONICS Zeb Pods B11 Gray Earbuds Upto 27Hours Playback'), key('Zebronics Pods B11 True Wireless Earbuds | Bluetooth v6.0'));
  assert.notEqual(key('ZEBRONICS Zeb Buds B11 Bluetooth Gaming'), key('Zebronics Pods B11 True Wireless Earbuds'));
});
