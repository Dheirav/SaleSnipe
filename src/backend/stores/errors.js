// "Blocked" and "the page changed" must never look like "no products".
class BlockedError extends Error {
  constructor(message) { super(message); this.name = 'BlockedError'; }
}
class LayoutChangedError extends Error {
  constructor(message) { super(message); this.name = 'LayoutChangedError'; }
}

module.exports = { BlockedError, LayoutChangedError };
