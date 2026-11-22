# Wanderly

Wanderly is a travel dashboard that helps you decide **where to go**, not just how to book once you already know. Most travel sites start with a hotel or flight search and assume you have a destination in mind. Wanderly starts earlier: you describe the kind of trip you want, and it shows you the places that fit, with the live information you need to choose between them, all in one place.

## What makes Wanderly different

- **Destination-first discovery.** Browse about 160 curated cities, islands and national parks. Filter by the month you want to travel, travel style (food, beaches, nature and so on), budget (`$` to `$$$`) and region. Sort by popularity, name, budget, or **"in season this month first"**, so the best places for your dates come to the top.
- **Weather you can trust.** Instead of relying on a single forecast, Wanderly fetches the current temperature from up to **three independent weather sources** and cross-checks them, so one bad reading doesn't mislead your plans.
- **Everything in one place.** Each destination page brings together live weather, hotels, flights, recent news about the city and country, country facts (flag, capital, currency) and a trip planner. There is no need to open five tabs.
- **Shortlist and compare.** Save the places you like and put them side by side to compare budget, season, weather and more. Your shortlist and preferences are saved in your browser, so they are still there when you come back.
- **Flexible views.** Switch between card and list layouts and between light and dark themes.
- **Fast and quota-friendly.** Search and filtering run on the server, and third-party responses are cached in a local database. Pages load quickly and the free API plans last.
- **Safe by design.** API keys stay on the Express server and are never sent to the browser or committed to Git.
- **Resilient.** If one data source has no answer, such as a flights provider, Wanderly falls back to a backup, and a missing source never takes down the whole app.

Behind the scenes, Wanderly combines several live data sources (country data, weather, hotels, flights, news and photos) through a single backend. See [API keys](#api-keys-and-how-to-get-them) for the full list and how to set them up.

## What you need

| Requirement | Notes |
|---|---|
| **Node.js 22.13 or newer** | Includes npm. The app uses Node's built-in `node:sqlite`, so older versions will not work. Check with `node --version`. |
| **Git Bash** (Windows) or any Bash terminal (macOS/Linux) | All commands below are written for Bash. On Windows, install [Git for Windows](https://git-scm.com/download/win), which includes Git Bash. |
| **API keys** | Free accounts at three sites. See [API keys](#api-keys-and-how-to-get-them). |
| **Internet connection** | The app calls third-party APIs and Wikipedia (for photos). |

No separate database install is needed. SQLite is built into Node and the database file is created automatically.

### System specifications

The app is light, so almost any computer from the last several years will run it. The hardware figures below are recommendations, not hard limits.

**Operating system**

| OS | Supported versions | Notes |
|---|---|---|
| **Windows** | Windows 10 (64-bit) or Windows 11 | Use **Git Bash** for the commands in this README. PowerShell and Command Prompt use different syntax (for example `cp` and `PORT=8788 npm run ...` will not work as written). |
| **macOS** | macOS 12 (Monterey) or newer, Intel or Apple Silicon | The built-in Terminal (zsh or Bash) works. |
| **Linux** | A current 64-bit distribution such as Ubuntu 22.04+, Debian 12+ or Fedora 38+ | Any Bash-compatible shell works. |

The project is developed on Windows 11 with Git Bash. A 64-bit OS is required, on either x64 (Intel/AMD) or ARM64 (for example Apple Silicon). The build tools install a native binary that matches your CPU, so a 32-bit system will not work.

**Hardware (recommended)**

| Component | Minimum | Recommended |
|---|---|---|
| **CPU** | Any 64-bit dual-core processor | Quad-core or better, for faster installs and builds |
| **Memory (RAM)** | 4 GB | 8 GB or more |
| **Free disk space** | 1 GB | 2 GB (about 500 MB or more for `node_modules`, plus the database and build output) |
| **Network** | Stable internet connection | Broadband. Weather, hotels, flights, news and photos are all fetched live. |

**Software**

| Software | Version | Why |
|---|---|---|
| **Node.js** | 22.13 or newer (declared in `package.json` under `engines`) | Runs the server and provides the built-in `node:sqlite` module |
| **npm** | Comes with Node.js | Installs dependencies and runs the scripts |
| **Git** | Any recent version | Clones the repository (and provides Git Bash on Windows) |
| **Web browser** | A current version of Chrome, Edge, Firefox or Safari | Runs the React 19 front end. Older browsers are not supported. |

**Network ports**

| Port | Used by | When |
|---|---|---|
| `5173` | Vite dev server (the website) | `npm run dev` |
| `8787` | Express API server | `npm run dev` and `npm start` |

Both ports must be free on your machine. See [Troubleshooting](#troubleshooting) if either is already in use.

**Outbound access.** Your network must allow HTTPS requests to the third-party services listed under [API keys](#api-keys-and-how-to-get-them) and to Wikipedia. Some school or office networks block these, in which case weather, hotels, flights, news or photos will not load.

## Setup and run

> **Windows 11 only.** The steps in this section are written and tested for a **Windows 11** computer. They are not guaranteed to work on Windows 10, macOS or Linux. Other systems need different install steps and may need different commands.

### Step 1: Install Node.js

Wanderly needs **Node.js 22.13 or newer** (npm is included).

**Option A: Installer (recommended for beginners)**

1. Go to <https://nodejs.org/en/download>.
2. Choose the **LTS** version for **Windows**, with the **x64** installer (`.msi`). On an ARM-based Windows 11 PC, choose **ARM64**.
3. Run the downloaded `.msi` file and click **Next** through the setup. Keep the default options. Make sure **Add to PATH** is selected.
4. Click **Finish** when the installation completes.

**Option B: Command line with winget**

Open **PowerShell** and run:

```powershell
winget install OpenJS.NodeJS.LTS
```

**Check the install.** Close and reopen your terminal, then run:

```bash
node --version   # must print v22.13.0 or higher
npm --version
```

If `node` is not recognized, restart your computer and try again. If the version is below 22.13, install the latest LTS release from the link above.

### Step 2: Install Git and Git Bash

**Git Bash** comes with Git for Windows. All commands below are written for Git Bash.

**Option A: Installer**

1. Go to <https://git-scm.com/download/win>.
2. Download **64-bit Git for Windows Setup** (the download starts automatically).
3. Run the installer and click **Next** through the setup. The default options work.
4. Click **Finish**.

**Option B: Command line with winget**

Open **PowerShell** and run:

```powershell
winget install --id Git.Git -e --source winget
```

**Open Git Bash.** Press the **Windows** key, type `Git Bash`, and press **Enter**. Check the install:

```bash
git --version
```

### Step 3: Download and run Wanderly

Run everything below in **Git Bash**.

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
#    For example, open it in Notepad:  notepad .env
#    or in VS Code:                    code .env

# 6. Start the app (API server on port 8787 and the website on port 5173)
npm run dev
```

Then open **http://localhost:5173** in your browser. Press `Ctrl+C` in the terminal to stop.

To start the app again later, open Git Bash, run `cd wanderly-travel-dashboard` (from the folder where you cloned it), and then `npm run dev`.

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

Two other settings are optional: `PORT` (the API server port, default `8787`) and `WANDERLY_DB_PATH` (a custom database location).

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

Each API above has a matching host variable in `.env.example` that already has a working default in the code. You only need to change one if you want to use a different RapidAPI provider: `RAPIDAPI_WEATHER_HOST`, `RAPIDAPI_WEATHER167_HOST`, `RAPIDAPI_NEWS_HOST`, `RAPIDAPI_GOOGLE_NEWS_HOST`, `RAPIDAPI_BOOKING_HOST`, `RAPIDAPI_GOOGLE_FLIGHTS_HOST` and `RAPIDAPI_FLIGHTS_FALLBACK_HOST`.

### What happens if a key is missing

The app still starts, but the matching feature shows an error or an empty state: no country sync without the REST Countries key, no weather without the weather keys, and no hotels, flights or news without the RapidAPI key. Restart `npm run dev` after editing `.env`.

### Troubleshooting

| Problem | Fix |
|---|---|
| `npm install` or startup fails with a `node:sqlite` error | Your Node is too old. Install Node 22.13 or newer. |
| Port 8787 or 5173 already in use | Stop the other process, or run `PORT=8788 npm run dev:api` (the Vite proxy points at 8787, so change `vite.config.js` too). |
| "key is missing on the server" | `.env` is missing or has an empty value. Check that it sits in the project root and restart. |
| Weather, hotels or flights fail with 403 | You have not subscribed to that API on RapidAPI. |

## Project layout

```
server/            Express API, SQLite schema, seeding and third-party calls
  data/            destinations.json (seed); the .db file is generated
src/api/           Browser-side clients for /api
src/pages/         Explore, DestinationDetails, CountryDetails, Shortlist, Compare
src/components/    Cards, filters, weather, trip planner, news
src/styles/        Design tokens and component styles (see DESIGN.md)
```
