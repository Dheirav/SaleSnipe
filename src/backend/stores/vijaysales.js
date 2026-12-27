const cheerio = require('cheerio');
const { parseRupees } = require('./price');
const { LayoutChangedError } = require('./errors');

const searchUrl = (q) => `https://www.vijaysales.com/search-listing?q=${encodeURIComponent(q)}`;

// Vijay Sales puts the SKU, price and stock state in data attributes.
function parse(html) {
  const $ = cheerio.load(html);
  const cards = $('.product-card[data-product-sku]');
  const offers = [];
  cards.each((_, el) => {
    const card = $(el);
    const id = card.attr('data-product-sku');
    const url = card.attr('data-product-url');
    const title = card.find('.product-name').first().text().trim();
    const price = parseRupees(card.attr('data-price'));
    if (!id || !url || !title || !price) return;
    const mrp = parseRupees(card.find('.originalPrice .price').first().text().replace(/\s+/g, ''));
    offers.push({
      store: 'vijaysales',
      storeProductId: id,
      title,
      price,
      mrp: mrp && mrp > price ? mrp : null,
      url,
      image: card.find('img.product__image').attr('src') || '',
      inStock: card.attr('data-outofstock') !== 'true',
    });
  });

  if (!offers.length && !/no results|\b0 products\b/i.test($('body').text())) {
    throw new LayoutChangedError(`vijaysales: ${cards.length} cards, none readable`);
  }
  return offers;
}

module.exports = { name: 'vijaysales', label: 'Vijay Sales', searchUrl, parse };
