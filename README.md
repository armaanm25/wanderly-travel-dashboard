# Wanderly

Wanderly is a travel dashboard for finding where to go next. It has about 160 popular destinations (cities, islands and national parks). You can search them, filter by month, travel style, budget and region, and sort the results. Each destination page shows:

- live weather, cross-checked across up to three weather sources
- hotels, flights and recent travel news
- a trip planner

You can also shortlist places, compare them side by side, and switch between card and list views and between light and dark themes. Your shortlist and preferences are saved in your browser.

## What you need

| Requirement | Notes |
|---|---|
| **Node.js 22.13 or newer** | Includes npm. The app uses Node's built-in `node:sqlite`, so older versions will not work. Check with `node --version`. |
| **Git Bash** (Windows) or any Bash terminal (macOS/Linux) | All commands below are written for Bash. On Windows, install [Git for Windows](https://git-scm.com/download/win), which includes Git Bash. |
| **API keys** | Free accounts at three sites. See [API keys](#api-keys-and-how-to-get-them). |
| **Internet connection** | The app calls third-party APIs and Wikipedia (for photos). |

No separate database install is needed. SQLite is built into Node and the database file is created automatically.

## Setup and run

Run everything below in a **Bash** terminal (Git Bash on Windows).

```bash
# 1. Get the code and go into the project folder
git clone <your-repository-url>
cd wanderly-travel-dashboard

# 2. Check your Node version (must print v22.13 or higher)
node --version

# 3. Install dependencies
npm install

# 4. Create your own .env file from the template
cp .env.example .env

# 5. Open .env and paste in your API keys (see the next section)
#    Any editor works, for example:  nano .env   or   code .env

# 6. Start the app (API server on port 8787 and the website on port 5173)
npm run dev
```

Then open **http://localhost:5173** in your browser. Press `Ctrl+C` in the terminal to stop.

The first start creates the database at `server/data/wanderly.db` and loads the destinations. It also downloads country data, which takes a few seconds.

### Production build

```bash
npm run build   # builds the site into dist/
npm start       # serves the site and the API together at http://localhost:8787
```

### Other commands

```bash
npm run lint    # check the code style
```

## API keys and how to get them

Wanderly needs **three keys**. The browser never sees them. They are used only by the Express server, which reads them from a local `.env` file.

**No real key is stored in this repository.** `.env` is listed in `.gitignore`, so it is never committed. Only `.env.example`, which has empty values, is in Git. Never paste a real key into `.env.example`, the code, or a commit.

Put the keys in your `.env` like this:

```bash
REST_COUNTRIES_API_KEY=your_restcountries_key
OPENWEATHER_API_KEY=your_openweather_key
RAPIDAPI_KEY=your_rapidapi_key
```

### 1. `REST_COUNTRIES_API_KEY`: REST Countries

**Used for:** country data (names, flags, capitals, currencies and so on). It is synced once a week and stored in the database.

1. Go to <https://restcountries.com> and sign up for a free account.
2. Open your dashboard or account page and create an API key.
3. Copy it into `REST_COUNTRIES_API_KEY`.

### 2. `OPENWEATHER_API_KEY`: OpenWeather

**Used for:** the main live weather reading.

1. Create a free account at <https://openweathermap.org/api>.
2. Open **My API keys** (<https://home.openweathermap.org/api_keys>). A default key is already there, or you can generate one.
3. Copy it into `OPENWEATHER_API_KEY`.

A new key can take up to a couple of hours to start working.

### 3. `RAPIDAPI_KEY`: RapidAPI (one key for several services)

**Used for:** hotels, flights, news, and two extra weather sources used to cross-check the temperature.

1. Create a free account at <https://rapidapi.com>.
2. Open any API page listed below and click **Subscribe to Test** (or **Pricing**). Choose the **Basic / free** plan.
3. On the API's **Playground** tab, copy the value of the `x-rapidapi-key` header. This is your key, and the same key works for every RapidAPI service.
4. Copy it into `RAPIDAPI_KEY`.
5. **Subscribe (free plan) to each API below.** One key works for all of them, but each API has to be subscribed to separately, or its feature will not work.

| API to subscribe to | Used for |
|---|---|
| Open Weather 13 (`open-weather13`) | Second weather source |
| Weather API167 (`weather-api167`) | Third weather source |
| Reuters Business and Financial News | Travel news |
| Google News 13 (`google-news13`) | City and country news |
| Booking.com (`booking-com15`) | Hotels (and flights backup) |
| Google Flights 2 (`google-flights2`) | Flights |

The free plans have monthly request limits. Responses are cached in the database (weather for 20 minutes, flights, hotels and news for 6 to 12 hours), so normal use stays within them.

### Optional settings

These are in `.env.example` and already have working defaults in the code. Only set them if you want to use a different RapidAPI provider:

`RAPIDAPI_WEATHER_HOST`, `RAPIDAPI_WEATHER167_HOST`, `RAPIDAPI_NEWS_HOST`, `RAPIDAPI_GOOGLE_NEWS_HOST`, `RAPIDAPI_BOOKING_HOST`, `RAPIDAPI_GOOGLE_FLIGHTS_HOST`, `RAPIDAPI_FLIGHTS_FALLBACK_HOST`.

Other optional variables are `PORT` (default `8787`) and `WANDERLY_DB_PATH` (a custom database location).

### What happens if a key is missing

The app still starts, but the matching feature shows an error or an empty state: no country sync without the REST Countries key, no weather without the weather keys, and no hotels, flights or news without the RapidAPI key. Restart `npm run dev` after editing `.env`.

### Troubleshooting

| Problem | Fix |
|---|---|
| `npm install` or startup fails with a `node:sqlite` error | Your Node is too old. Install Node 22.13 or newer. |
| Port 8787 or 5173 already in use | Stop the other process, or run `PORT=8788 npm run dev:api` (the Vite proxy points at 8787, so change `vite.config.js` too). |
| "key is missing on the server" | `.env` is missing or has an empty value. Check that it sits in the project root and restart. |
| Weather, hotels or flights fail with 403 | You have not subscribed to that API on RapidAPI. |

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
