# SaleSnipe: audit, market survey and SWOT

Date: 27 December 2026 (IST). Code audited: commit `f2b3c3b`.

## Status after the rebuild (27 December 2026)

Everything below this section describes the code **before** the rebuild on branch `fix/comparison-rebuild`. Keep it as the record of what was wrong.

**Now:** earbuds only, Flipkart and Vijay Sales, prices read from the database.

| Check | Result |
| --- | --- |
| Tests | 25 pass, 0 fail |
| Live fetch, 21:10 to 21:45 IST | 139 of 139 store searches succeeded (one evening, not a reliability log) |
| Products | 156, of which 8 are on both stores |
| Matching | The rules first joined 10. Two were wrong (an over-ear headphone, and an ANC model joined with a non-ANC one). Both are fixed. The remaining 8 were judged from listing titles by Claude, not checked by hand. |
| UI | Browse, search, product, register, watchlist and alert walked through at 1280 and 375 px, no console errors, no horizontal scroll |
| Alert email | Delivered to a local mail sink, and not sent a second time. No real provider was tried. |

Not yet shown: reliability over days, accuracy on 50 or more hand-checked offers, a real phone, permission from either store. Some matches may have been missed. See `BACKLOG.md`.

---

## 1. The short answer

SaleSnipe is meant to be **one place to browse products and compare their prices across stores**.

It does not do that yet. In a live test, one of the four stores returned products, its prices were wrong, and no product was compared with the same product elsewhere. Two things are missing at the root: a reliable way to get each store's data, and a way to know that two listings are the same product.

As a business, a general comparison site is a poor bet, because the established ones earn little for their size and affiliate rates on electronics are very low. As a project, a narrow version (one category, a few stores, correct matching) is achievable and worth building. That last part is my judgement.

## 2. How this was checked

| Check | What was done |
|---|---|
| Code | Read the backend, the main frontend pages, README and BACKLOG. Not every line of the scrapers, `src/tools` or `src/cli` |
| Build and API | Installed, built the frontend, ran the backend on a temporary MongoDB |
| Live scrape | One search, "boat airdopes", per store, once, from this machine. No retries of my own, no CAPTCHA solving |
| UI | Scripted headless browser at 1280px and 375px, replaying the captured Amazon results so the stores were not hit again |
| Email | Alerts sent to a local mail sink, then with the server down, then with no configuration |
| Market | Primary pages where they could be read; the rest from web search |

**[ran]** means reproduced. **[read]** means from the code only. Evidence is in `audit-evidence/`.

## 3. Live scrape results [ran]

| Store | Time | Products | What happened |
|---|---|---|---|
| Amazon US | 12 s | 8 | Page loaded. Prices and IDs are wrong (see 4.1) |
| Amazon India | 40 s | 0 | Amazon served a "503 Service Unavailable" page |
| Flipkart | 42 s | 0 | **The page loaded full of products and none were read.** Its CSS selectors no longer match |
| eBay | 8 s | 0 | eBay served an error page |

All four reported no error. To the app, "blocked", "layout changed" and "nothing found" look the same.

This is one run from one network on one day, with the Chrome 121 that the project pins. The two error pages may not happen every time. The Flipkart failure will, until the selectors are replaced.

**The two Indian stores, which matter most to an Indian shopper, both returned nothing.**

## 4. Audit findings

### 4.1 The product gives wrong answers

1. **Amazon products are identified by their position in the search results.** The ID is taken from the last part of the URL, which is `ref=sr_1_1`, `ref=sr_1_4` and so on. I searched once, then searched for a different item that landed in position 1. The app returned the earlier boAt earbuds, with the new item's price written onto them. **[ran]** Every later search can overwrite unrelated products, so stored prices and history for Amazon cannot be trusted.
2. **Prices are labelled with the wrong currency.** Amazon treated this connection as delivering to Oman, and the app labels every Amazon US price USD. **[ran]** The values have three decimals, as Omani rial does, so I infer they are rial shown as dollars.
3. **Some prices are not prices at all.** The search page showed earbuds at **$8,553,354.00**. **[ran]**
4. **The same product is never matched across stores.** Results from each store are separate records with no link between them. **[read]** This is the feature that makes a comparison platform, and it does not exist.
5. **Lakh prices are parsed about 100,000 times too low.** `₹1,29,999` becomes `1.29`. **[ran]** on the parser. It is used by Flipkart's product page path and by eBay and Amazon. **[read]**
6. **Failures are silent**, as section 3 shows. **[ran]**
7. **Real sales are thrown away**, because the search path rejects any change above 50 percent. **[read]**
8. **The first price is lost** for products saved through collections. **[read]**

### 4.2 UI

What works: register, log in, search results from stored data, opening a product, adding to the watchlist, creating an alert, the watchlist, the dashboard and changing currency. **[ran]**

| Problem | Checked |
|---|---|
| **No navigation on a phone.** At 375px only the logo shows, so Search, Watchlist, Dashboard, login and logout are unreachable from the header | **[ran]** |
| An existing alert is forgotten on reload: the button goes back to "Create Alert", so duplicates can be made | **[ran]** |
| The product page shows the price in rupees and asks for the alert amount in USD | **[ran]** |
| The home page advertises "AI Price Predictions", which never appear | **[ran]** |
| The product page requests predictions and sentiment from methods that do not exist, and the bell does the same for notifications. All three fail silently | **[ran]** |
| Search results offer no sorting by price and no side by side view, which are the two things a comparison needs | **[read]** |
| The footer says 2023, and Settings tells users to "contact support" to change their name | **[ran]**, **[read]** |

The cause of the missing calls is that `services/api.ts` and `services/api.js` both exist and the build picks the `.js` one, which lacks those methods. **[ran]**

Not covered: loading and error states, very long lists, real phones and other browsers.

### 4.3 Email alerts

| Case | Result [ran] |
|---|---|
| Development mode, mail server up | Email delivered, correct subject and recipient |
| Development mode, mail server down | Not sent after about 117 s, **alert still marked as notified** |
| `NODE_ENV` unset, no mail settings | Not sent, **alert still marked as notified** |

A failed email is never retried, so the user loses that alert for good. Delivery through a real mail provider was not tested, because there are no credentials.

Also: deleting an alert returns 500 with `alert.remove is not a function`. **[ran]**

### 4.4 Predictions and sentiment

Predictions return 500 for every product (the input to `tensor3d` has the wrong shape), and the daily job calls `trainAndPredict`, which does not exist. **[ran]** Sentiment works on seeded data, but I found no path that collects reviews. **[read]** Neither helps a user compare prices.

### 4.5 Security: do not deploy as it is

| Problem | Checked |
|---|---|
| Anyone can change any product's price without logging in | **[ran]** |
| Passwords are written to the server log | **[ran]** |
| The JWT secret falls back to a string in the public repo, so a token can be forged for a known user ID | **[ran]** |
| Search text goes straight into `new RegExp` | **[read]** |
| The browser runs with `--no-sandbox` and `--disable-web-security` | **[read]** |
| No rate limiting, and login reveals whether an email exists | **[read]** |
| `npm audit`: 48 advisories in the root (7 critical), 76 in the frontend (5 critical, including build tooling) | **[ran]** |

### 4.6 Architecture

- **Scraping happens while the user waits.** A search opens four browsers. The slowest took 42 s, and the UI gives up at 15 s and then sends the request again. The timing is **[ran]**, the repeat is **[read]**.
- **The browsers open visible windows**, so the app cannot run on an ordinary server. **[read]**
- **Concurrent searches close each other's browsers.** **[read]**
- **Duplicate code** (`api.ts` and `api.js`, two auth middlewares, `app.js` and `server.js`, `ResultsList` which search does not use). **[read]**
- **No tests.** CI only checks that the frontend builds.
- `.env.example` is in the README but not in the repo, and `ws` is used but not declared.

The BACKLOG correctly names silent empty results and headless detection, and both happened in the live test. It is out of date on tests (there are none, not one) and CI (there is some now).

## 5. Market survey

### 5.1 The market being compared

Bain's [2026 report](https://www.bain.com/insights/how-india-shops-online-2026/) puts Indian online retail at **$65 to 66 billion** of goods in 2025, with **290 to 300 million shoppers**, growing to $170 to 180 billion by 2030. Quick commerce is projected at $65 to 70 billion by 2030.

This is the size of what gets compared, not of the comparison business. I found no credible figure for the latter.

### 5.2 What comparison sites earn

| Company | Revenue | Note |
|---|---|---|
| [91mobiles](https://inc42.com/company/91mobiles/financials/) | About ₹46 to 50 crore, FY25 | Inc42 estimate, and its own page gives two figures. It also publishes content, so this is probably not all comparison |
| [Smartprix](https://inc42.com/company/smartprix/financials/) | About ₹4.6 crore, FY24, down 10 percent | Inc42 estimate. It describes itself as serving over 20 million monthly shoppers |

And the fees a new site would earn:

- [Amazon India's fee schedule](https://affiliate-program.amazon.in/help/node/topic/GRXPHT8U84RAYDXZ) (December 2026): **0.5 percent on PCs, electronics and cameras**, 1 percent on mobile phones, and 0 percent on many listed phone models. A ₹1,000 electronics sale earns ₹5.
- [Flipkart's affiliate page](https://affiliate.flipkart.com/) advertises up to 5 percent on mobiles and 6 percent on computers. These are ceilings, and I did not read the detailed schedule or confirm that new signups are open.

### 5.3 Who else does this

| Product | What it covers | Relevance |
|---|---|---|
| Smartprix, MySmartPrice, 91mobiles | Specification catalogues with prices across stores, strongest in phones and electronics | The direct competitors. Their sites refused my fetch, so their current features are not checked here |
| [Flipkart affiliate testimonial](https://affiliate.flipkart.com/) | MySmartPrice is described as one of India's largest price comparison sites | Shows stores do work with comparison sites |
| Google Shopping | Many merchants inside Google Search | The default for most people. India specific features not confirmed |
| [BuyHatke](https://chromewebstore.google.com/detail/buyhatke-price-history-tr/ojplmecpdpgccookcobabopnaifgidhf) | Comparison, history and alerts on the store page. About 1M extension users | Meets shoppers where they already are |
| [Price History](https://pricehistory.app/) | Amazon India, Flipkart, Croma, Reliance Digital, Vijay Sales | History and alerts |
| [Amazon.in Rufus](https://press.aboutamazon.com/in/news/retail/2026/3/amazon-in-brings-ai-powered-festive-shopping-for-navratri-gudi-padwa-and-eid-celebration) | 30 to 90 day history and target price alerts, Amazon only | Removes the single store reason to leave Amazon |
| [QuickCompare](https://quickcompare.ai/) and similar | Quick commerce and grocery prices side by side. QuickCompare claims over 10 lakh shoppers | A newer and faster moving comparison space |

### 5.4 Getting the data

This is the hardest part of the project, harder than the code.

- **Scraping.** [Flipkart's terms](https://www.flipkart.com/pages/terms) forbid using a "page-scrape", "robot" or "spider" to "access, acquire, copy or monitor" the site. Amazon's terms page returned 503, so I have not read them, though secondary sources say they are similar. The live test shows the practical side.
- **Amazon's API** needs [10 qualifying sales in the past 30 days](https://affiliate-program.amazon.com/creatorsapi/docs). That page is for the US programme; I did not check the India one. A new site has to send sales before it can get the data.
- **Flipkart** documents an [affiliate API](https://affiliate.flipkart.com/api-docs/af_prod_ref.html). Access for new accounts is unconfirmed, and it is the first thing to try.
- **ONDC** has open search APIs, but Amazon is not reachable that way as far as I found, and I did not verify what a comparison app can get from it.

## 6. SWOT

### Strengths
- The skeleton exists: search, product pages, watchlist, alerts, accounts, currency switching, and a layout that fits a phone screen width.
- Price history is stored, which many pure comparison pages lack.
- MIT licensed and can be self-hosted.
- No commission motive today, so it could rank purely by price.

### Weaknesses
- One store of four returned anything, and its data was wrong.
- No product matching, so no comparison.
- No catalogue: nothing to browse until a search has been run.
- Slow, because it scrapes while the user waits.
- No phone navigation, no sorting or filtering by price.
- Serious security gaps and no tests.

### Opportunities
- **One narrow category done properly**, where matching is tractable because model numbers are clear (for example earbuds, monitors or SSDs).
- Effective price after bank offers, coupons and delivery, which is what an Indian buyer actually pays. I did not check how well incumbents do this.
- Stores the big comparison sites cover thinly. These still need to be identified.
- A personal or small group tool, where volume is low enough to be polite to the stores.

### Threats
- Bot blocking and layout changes, both seen in the live test.
- Terms of service enforcement, especially if it grows.
- Very low affiliate rates, so traffic may never pay for upkeep.
- Established catalogues with years of matching work, and Google above them.
- AI shopping assistants doing the comparison inside a chat.

## 7. Where I would take it

| Path | What it is | Verdict |
|---|---|---|
| A. Narrow comparison tool | One category, two or three stores, a real catalogue with matched products | **Recommended** |
| B. Portfolio cleanup | Make what exists correct, safe and tested | Good if the aim is to show engineering |
| C. General comparison platform | Everything, everywhere | Not without funding, data agreements and a team |

For path A, in order:

1. **Secure it:** protect or remove the price update route, stop logging bodies, require `JWT_SECRET`, escape search text.
2. **Get data you can trust:** apply for Flipkart affiliate access first. For anything scraped, use the store's real product ID, read the currency from the page, add fixture tests, and treat zero results as an error.
3. **Build the catalogue:** a `Product` (brand, model) with many `Offers` (one per store, with price, currency, URL and time checked). Match on brand and model number, and let yourself correct matches by hand.
4. **Fetch in the background.** Pages read from the database and show "checked 2 hours ago".
5. **Make the UI a comparison:** category browsing, offers side by side, sort by price, a working phone menu.
6. **Cut** the prediction model, the sentiment feature, Amazon US and eBay.

The test of step 3 is simple: take 50 products and check by hand how many offers are matched correctly. If that number is poor, nothing built on top of it will help.

## 8. What is still unverified

- Amazon.in's terms (503), Smartprix and MySmartPrice's own pages (403), and Google's help page on price tracking (404).
- Whether the Flipkart and Amazon India APIs accept a new applicant. Only applying will tell.
- Email through a real provider, and the UI on a real phone.
- Scraper behaviour on other days and networks.
