const cheerio = require('cheerio');
const { parseRupees } = require('./price');
const { LayoutChangedError } = require('./errors');

const searchUrl = (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`;

// Flipkart's class names are generated and change often, so this relies only on
// data-id (its product ID), the image alt text, the JSON-LD list and "₹" text.
function parse(html) {
  const $ = cheerio.load(html);

  const fullNames = new Map();
  $('script[type="application/ld+json"]').each((_, el) => {
    let data;
    try { data = JSON.parse($(el).text()); } catch { return; }
    for (const block of [].concat(data)) {
      for (const item of block.itemListElement || []) {
        const pid = String(item.url || '').match(/[?&]pid=([A-Z0-9]+)/)?.[1];
        if (pid && item.name) fullNames.set(pid, item.name);
      }
    }
  });

  const cards = $('div[data-id]');
  const offers = [];
  cards.each((_, el) => {
    const card = $(el);
    const id = card.attr('data-id');
    const href = card.find('a[href*="/p/"]').first().attr('href');
    const img = card.find('img[alt]').first();
    const title = fullNames.get(id) || img.attr('alt');
    const amounts = card.find('*')
      .filter((__, node) => $(node).children().length === 0 || /^₹[\d,]+$/.test($(node).text().trim()))
      .map((__, node) => $(node).text().trim()).get()
      .filter((t) => t.startsWith('₹'))
      .map(parseRupees)
      .filter(Boolean);
    if (!id || !href || !title || !amounts.length) return;

    const price = amounts[0];
    const url = new URL(href, 'https://www.flipkart.com');
    offers.push({
      store: 'flipkart',
      storeProductId: id,
      title: title.trim(),
      price,
      mrp: amounts.find((a) => a > price) || null,
      url: `${url.origin}${url.pathname}?pid=${id}`,
      image: img.attr('src') || '',
      inStock: !/currently unavailable|sold out|out of stock/i.test(card.text()),
    });
  });

  if (!offers.length && !/no results found/i.test($('body').text())) {
    throw new LayoutChangedError(`flipkart: ${cards.length} cards, none readable`);
  }
  return offers;
}

module.exports = { name: 'flipkart', label: 'Flipkart', searchUrl, parse };
