// Decides which listings are the same earbuds. It prefers leaving two listings
// apart over joining them wrongly, because a wrong match shows a false saving.

const BRANDS = [
  'boat', 'boult', 'oneplus', 'realme', 'noise', 'jbl', 'sony', 'samsung', 'apple',
  'oppo', 'redmi', 'xiaomi', 'nothing', 'cmf', 'sennheiser', 'skullcandy', 'mivi',
  'ptron', 'truke', 'portronics', 'zebronics', 'soundcore', 'jabra', 'bose', 'vivo',
  'iqoo', 'beats', 'motorola', 'philips', 'hammer', 'fire-boltt',
];

// The model name ends where the description starts.
const STOP = new Set([
  'truly', 'true', 'wireless', 'tws', 'earbuds', 'earbud', 'earphones', 'earphone',
  'headset', 'headphones', 'bluetooth', 'with', 'w', 'in', 'ear', 'up', 'upto', 'bt',
  'and', 'for', 'noise', 'battery', 'gaming', 'dual', 'deep', 'open-ear', 'ows', 'active', 'noise-cancelling', 'hybrid',
]);
// A colour after the model name, which some titles give without brackets.
const COLOUR = /^(black|white|gray|grey|blue|green|red|pink|beige|purple|silver)$/;
const SPEC = /^\d+(\.\d+)?(h|hr|hrs|hours?|mm|db|ms|mah)$/;

const ACCESSORY = /\b(buds wireless ?\d\w*|cover|skin|pouch|ear ?pads?|replacement|case cover|protective|strap|lanyard|neckband|speaker|charger|cable)\b/i;
const EARBUDS = /\b(tws|ear ?buds?|buds\w*|airdopes|true wireless|truly wireless|wf-)/i;

// The "Max" models and anything over the ear are headphones, whatever they are called.
const HEADPHONES = /\b(buds|airpods) max\b|\b(over|on)[- ]ear\b/i;

const isEarbuds = (title) => EARBUDS.test(title) && !ACCESSORY.test(title) && !HEADPHONES.test(title);

function identify(title) {
  // The stores' own spelling slips would otherwise split one model into two.
  const clean = String(title).toLowerCase()
    .replace(/[’'\u200B-\u200F\uFEFF]/g, '')
    .replace(/\bquitecomfort\b/g, 'quietcomfort')
    .trim()
    .replace(/^cmf by nothing\b/, 'cmf')
    .replace(/^(\w+) \1\b/, '$1');
  const brand = BRANDS.find((b) => clean === b || clean.startsWith(`${b} `));
  if (!brand) return null;

  let rest = clean.slice(brand.length);
  // Zebronics repeats itself as "Zeb" in front of the model on some listings only.
  if (brand === 'zebronics') rest = rest.replace(/^ zeb[- ]/, ' ');
  // Sony's model number is the whole identity; a colour suffix like /bz is not.
  if (brand === 'sony') {
    const code = rest.match(/\bwf-?([a-z]{0,2}\d+[a-z]*)/);
    if (code) return { key: `sony wf${code[1]}`, brand, model: `wf-${code[1]}` };
  }
  // "(S)" and "(2nd Gen)" name a variant, so they must survive the cut below.
  rest = rest.replace(/\((\w{1,2}|[^)]*\bgen\b[^)]*)\)/g, ' $1 ');

  // Cut at the first separator that introduces a feature list.
  const head = rest.split(/[|,([{:;]|\s[-–—]\s/)[0]
    .replace(/\bw\//g, ' with ')
    .replace(/\+/g, ' plus ');
  const words = head.split(/\s+/).filter(Boolean);
  const model = [];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const next = words[i + 1] || '';
    if (STOP.has(word) || SPEC.test(word)) break;
    if (/^\d+$/.test(word) && /^(h|hr|hrs|hours?|mm|db|ms)\b/.test(next)) break;
    model.push(word);
    if (model.length > 6) return null; // a sentence, not a model name
  }
  while (model.length > 1 && COLOUR.test(model.at(-1))) model.pop();
  // A bare line name ("Airdopes", "Nord Buds") is too vague to compare.
  const vague = ['', 'airdopes', 'buds', 'nord buds', 'wave', 'galaxy buds', 'air', 'quietcomfort'];
  if (vague.includes(model.join(' '))) return null;

  const key = `${brand} ${model.join(' ')}`;
  return { key, brand, model: model.join(' ') };
}

module.exports = { identify, isEarbuds, BRANDS };
