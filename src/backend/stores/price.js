// Indian listings group digits as 1,29,999, so commas are never a decimal point here.
function parseRupees(text) {
  const m = String(text ?? '').trim().match(/^(?:₹|Rs\.?|INR)?\s*(\d[\d,]*(?:\.\d{1,2})?)$/i);
  if (!m) return null;
  const value = Number(m[1].replace(/,/g, ''));
  return value > 0 ? value : null;
}

module.exports = { parseRupees };
