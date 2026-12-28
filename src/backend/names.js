// Matching keys are lower case. These turn them back into what people read.
const WORDS = {
  boat: 'boAt', jbl: 'JBL', oneplus: 'OnePlus', realme: 'realme', anc: 'ANC', cmf: 'CMF',
  iqoo: 'iQOO', ptron: 'pTron', ps5: 'PS5', proclip: 'ProClip', duopods: 'DuoPods',
};
const STORES = { flipkart: 'Flipkart', vijaysales: 'Vijay Sales' };

const productName = (title) => title.split(' ').map((w) => {
  if (WORDS[w]) return WORDS[w];
  if (/^(wf|vs|t)\w*\d/.test(w)) return w.toUpperCase().replace(/^WF-?/, 'WF-');
  return w.charAt(0).toUpperCase() + w.slice(1);
}).join(' ');
const storeName = (s) => STORES[s] || s;

module.exports = { productName, storeName };
