export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const STORES: Record<string, string> = { flipkart: 'Flipkart', vijaysales: 'Vijay Sales' };
export const storeName = (s: string) => STORES[s] || s;

const BRANDS: Record<string, string> = { boat: 'boAt', jbl: 'JBL', oneplus: 'OnePlus', realme: 'realme', cmf: 'CMF', iqoo: 'iQOO', ptron: 'pTron' };
// Brand filter values are lower case. Product titles arrive ready to show.
export const brandName = (b: string) => BRANDS[b] || b.charAt(0).toUpperCase() + b.slice(1);

export const when = (iso: string) => new Date(iso).toLocaleString('en-IN', {
  day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
});
