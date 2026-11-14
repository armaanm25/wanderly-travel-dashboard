# Wanderly

A travel dashboard for finding where to go next. Browse about 160 popular destinations (cities, islands and national parks), filter them by month, travel style, budget and region, then check live weather, hotels, flights and travel news for each one.

## Running it

Requires Node.js 22.13 or newer (it uses the built-in `node:sqlite` module).

```bash
npm install
cp .env.example .env   # then fill in your API keys
npm run dev            # starts the API server (port 8787) and Vite (port 5173)
```

Open http://localhost:5173.

For production, `npm run build` and then `npm start`. The Express server hosts the built site and the API together.

## How it fits together

```
Browser (React + Vite)  ──/api──▶  Express server  ──▶  SQLite (server/data/wanderly.db)
                                        │
                                        └──▶  REST Countries, OpenWeather, RapidAPI
                                              (Booking.com, Google Flights, Reuters,
                                              Google News), Wikipedia
```

- **API keys stay on the server.** The browser only calls `/api/...`, so no keys are shipped in the JavaScript bundle. Keys are read from `.env` (see `.env.example`).
- **The database** holds three things:
  - `destinations`: seeded from `server/data/destinations.json` on every start-up. Edit that file to add or change places.
  - `countries`: synced from REST Countries once a week.
  - `api_cache`: third-party responses with an expiry time, so repeated requests don't use up API quotas. Weather is cached for 20 minutes, flights, hotels and news for 6 to 12 hours, and airport lookups for 30 days.
- **Search and filtering happen on the server.** Explore sends the search text, filters, sort order and page number to `/api/destinations`, and gets back one page of results.
- **Photos** come from each place's Wikipedia article. They are fetched in the background and stored in the database.

### API

| Endpoint | Returns |
|---|---|
| `GET /api/destinations?q=&region=&month=&style=&budget=&country=&ids=&sort=&page=&pageSize=` | A page of destinations |
| `GET /api/destinations/:id` | One destination plus others in the same country |
| `GET /api/filters` | Regions, styles and budgets, with counts |
| `GET /api/countries`, `GET /api/countries/:id` | Countries, or one country with its destinations |
| `GET /api/weather?destination=:id` or `?country=:alpha3` | Live weather, cross-checked across up to three sources |
| `GET /api/flights/airports`, `/api/flights/search` | Cached Google Flights proxy |
| `GET /api/hotels/destinations`, `/api/hotels/search` | Cached Booking.com proxy |
| `GET /api/news/reuters`, `/api/news/google` | Cached news proxy |
| `GET /api/health` | Row counts, for a quick check |

Sort values: `popular`, `season` (in season this month first), `name`, `budget-low`, `budget-high`.

### Adding a destination

Add an entry to `server/data/destinations.json` and restart the server:

```json
{ "id": "porto", "name": "Porto", "country": "PRT", "lat": 41.1579, "lon": -8.6291,
  "airport": "OPO", "tags": ["city", "food"], "months": [5, 6, 7, 8, 9], "budget": 1,
  "blurb": "Port wine cellars and the Douro river.", "aliases": ["Douro Valley"],
  "wiki": "Porto" }
```

`country` is the ISO alpha-3 code. `months` are the best months to visit (1 to 12). `budget` runs from 1 (`$`) to 3 (`$$$`). `wiki` is optional and names the Wikipedia article used for the photo. The order of the file sets the "Most popular" ranking.

## Project layout

```
server/            Express API, SQLite schema, seeding and third-party calls
  data/            destinations.json (seed); the .db file is generated
src/api/           Browser-side clients for /api
src/pages/         Explore, DestinationDetails, CountryDetails, Shortlist, Compare
src/components/    Cards, filters, weather, trip planner, news
src/styles/        Design tokens and component styles (see DESIGN.md)
```
