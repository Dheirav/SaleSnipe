# SaleSnipe

Compares earbud prices between Flipkart and Vijay Sales, keeps the price history it has seen, and emails you when a product drops to your target.

It is a small project with a narrow claim on purpose: one category and two stores, where each match can be checked by hand.

## How it works

1. A background job searches both stores with a headless browser and saves what it finds.
2. After the searches, it looks up models seen on only one store on the other one.
3. Listings are matched into products by brand and model. A listing whose model cannot be read is left out, and a price gap above 60 percent is flagged instead of being shown as a saving.
4. The web pages only read from the database, so a store blocking a fetch does not break the site.

## Setup

Needs Node 22.12 or later and MongoDB.

```bash
npm run up                  # http://localhost:3000
```

That command creates `.env` with a random secret, uses the MongoDB already running on your machine or starts one with its data in `~/salesnipe-db`, installs and builds what is missing, and starts the server. If no prices have been fetched in the last six hours it fetches them in the background, which takes about half an hour the first time. Stop the server with Ctrl+C. If the command started MongoDB itself, stop that with `mongod --shutdown --dbpath ~/salesnipe-db`.

For frontend development, run `npm start` in one terminal and `npm start --prefix src/frontend` in another. The dev server is on port 3001.

`npm start` also refreshes prices every six hours and sends due alerts. Alerts need `EMAIL_HOST` and the related settings in `.env`.

## Checking that it works

| Command | What it shows |
| --- | --- |
| `npm test` | Parsers against saved store pages, matching, and the API. API tests need `MONGODB_TEST_URI`, and that database is wiped. |
| `npm run report` | How often each store's fetch succeeded, and how old the prices are. |
| `npm run report matches` | Every product matched across stores, to check by hand. |
| `sh scripts/progress.sh <log> --watch` | Progress of a refresh whose output was saved to `<log>`. |

To correct a wrong or missed match, add `"store:productId": "brand model"` to `src/backend/matchOverrides.json`, then run `npm run rematch`. The same command re-applies changed matching rules to stored prices.

## Limits

- Only two stores. Amazon India, Croma and Reliance Digital refused a plain headless browser, and this project does not disguise itself to get past that.
- The parsers depend on the stores' page layout. When it changes, the fetch is recorded as failed and the saved prices go stale.
- Matching is rule based. It can miss a match, and it can wrongly join two variants of a model.
- Price history starts from the first time this install saw a listing.
- Flipkart's terms prohibit automated scraping, and other stores may too. Treat this as a personal or demonstration project, and use an official feed or affiliate API before running it publicly.
