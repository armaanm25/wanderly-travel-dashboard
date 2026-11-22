import { Router } from "express";

import { db, normalizeText } from "./db.js";
import { getWeather, hosts, rapidGet, UpstreamError } from "./upstream.js";

export const api = Router();

const TAGS = ["beach", "city", "culture", "food", "nature", "nightlife", "adventure"];
const SORTS = ["popular", "season", "name", "budget-low", "budget-high"];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/* =========================================================
   Row mapping
   ========================================================= */

const DESTINATION_COLUMNS = `
  d.id, d.name, d.country_id, d.lat, d.lon, d.airport, d.tags, d.best_months,
  d.budget, d.blurb, d.aliases, d.popularity, d.image_url, d.wiki_url,
  c.code AS c_code, c.name AS c_name, c.region AS c_region,
  c.subregion AS c_subregion, c.capital AS c_capital, c.currency AS c_currency,
  c.languages AS c_languages, c.flag AS c_flag, c.flag_url AS c_flag_url
`;

function parseList(value) {
  try {
    const list = JSON.parse(value ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function toCountry(row, prefix = "") {
  const get = (field) => row[`${prefix}${field}`];

  return {
    id: prefix ? row.country_id : row.id,
    code: get("code") ?? "",
    name: get("name") ?? "",
    region: get("region") ?? "",
    subregion: get("subregion") ?? "",
    capital: get("capital") ?? "",
    currency: get("currency") ?? "",
    languages: parseList(get("languages")),
    flag: get("flag") ?? "",
    flagUrl: get("flag_url") ?? "",
  };
}

function toDestination(row) {
  return {
    id: row.id,
    name: row.name,
    lat: row.lat,
    lon: row.lon,
    airport: row.airport,
    tags: parseList(row.tags),
    bestMonths: parseList(row.best_months),
    budget: row.budget,
    blurb: row.blurb,
    aliases: parseList(row.aliases),
    popularity: row.popularity,
    image: row.image_url ?? "",
    wikiUrl: row.wiki_url ?? "",
    country: row.c_name
      ? toCountry(row, "c_")
      : { id: row.country_id, name: row.country_id },
  };
}

function toCountryDetails(row) {
  return {
    ...toCountry(row),
    officialName: row.official_name ?? "",
    population: row.population ?? 0,
  };
}

function intParam(value, { min, max, fallback }) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

/* =========================================================
   Destinations: search, filter, sort and page on the server
   ========================================================= */

// GET /api/destinations?q=&region=&month=&style=&budget=&country=&ids=&sort=&page=&pageSize=
api.get("/destinations", (req, res) => {
  const where = [];
  const params = [];

  const q = normalizeText(String(req.query.q ?? ""));

  // Every word has to match the place, its other names, its tags or its country.
  q.split(" ")
    .filter(Boolean)
    .slice(0, 6)
    .forEach((word) => {
      where.push(
        "(d.search_text LIKE ? OR c.search_text LIKE ? OR d.tags LIKE ?)",
      );
      params.push(`%${word}%`, `%${word}%`, `%"${word}%`);
    });

  if (req.query.region) {
    where.push("c.region = ?");
    params.push(String(req.query.region));
  }

  if (req.query.country) {
    where.push("d.country_id = ?");
    params.push(String(req.query.country).toUpperCase());
  }

  const month = intParam(req.query.month, { min: 1, max: 12, fallback: null });

  if (month) {
    where.push("EXISTS (SELECT 1 FROM json_each(d.best_months) WHERE value = ?)");
    params.push(month);
  }

  const style = String(req.query.style ?? "");

  if (TAGS.includes(style)) {
    where.push("EXISTS (SELECT 1 FROM json_each(d.tags) WHERE value = ?)");
    params.push(style);
  }

  const budget = intParam(req.query.budget, { min: 1, max: 3, fallback: null });

  if (budget) {
    where.push("d.budget = ?");
    params.push(budget);
  }

  if (req.query.ids) {
    const ids = String(req.query.ids).split(",").filter(Boolean).slice(0, 100);

    if (ids.length > 0) {
      where.push(`d.id IN (${ids.map(() => "?").join(",")})`);
      params.push(...ids);
    }
  }

  const sort = SORTS.includes(req.query.sort) ? req.query.sort : "popular";
  const seasonMonth =
    intParam(req.query.forMonth, { min: 1, max: 12, fallback: null }) ??
    new Date().getMonth() + 1;

  const orderBy = {
    popular: "d.popularity",
    season: `EXISTS (SELECT 1 FROM json_each(d.best_months) WHERE value = ${seasonMonth}) DESC, d.popularity`,
    name: "d.name COLLATE NOCASE",
    "budget-low": "d.budget, d.popularity",
    "budget-high": "d.budget DESC, d.popularity",
  }[sort];

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const from = "FROM destinations d LEFT JOIN countries c ON c.id = d.country_id";

  const total = db
    .prepare(`SELECT COUNT(*) AS n ${from} ${whereSql}`)
    .get(...params).n;

  const pageSize = intParam(req.query.pageSize, { min: 1, max: 48, fallback: 12 });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = intParam(req.query.page, { min: 1, max: totalPages, fallback: 1 });

  const rows = db
    .prepare(
      `SELECT ${DESTINATION_COLUMNS} ${from} ${whereSql}
       ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({
    items: rows.map(toDestination),
    total,
    page,
    pageSize,
    totalPages,
  });
});

// GET /api/destinations/:id -> one destination plus others in the same country
api.get("/destinations/:id", (req, res) => {
  const row = db
    .prepare(
      `SELECT ${DESTINATION_COLUMNS}
       FROM destinations d LEFT JOIN countries c ON c.id = d.country_id
       WHERE d.id = ?`,
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ message: "Destination not found." });
  }

  const related = db
    .prepare(
      `SELECT ${DESTINATION_COLUMNS}
       FROM destinations d LEFT JOIN countries c ON c.id = d.country_id
       WHERE d.country_id = ? AND d.id != ?
       ORDER BY d.popularity LIMIT 6`,
    )
    .all(row.country_id, row.id);

  res.json({
    destination: toDestination(row),
    related: related.map(toDestination),
  });
});

// GET /api/filters -> options with counts, so the UI only offers what exists
api.get("/filters", (req, res) => {
  const regions = db
    .prepare(
      `SELECT c.region AS value, COUNT(*) AS count
       FROM destinations d JOIN countries c ON c.id = d.country_id
       WHERE c.region IS NOT NULL
       GROUP BY c.region ORDER BY c.region`,
    )
    .all();

  const styles = db
    .prepare(
      `SELECT t.value AS value, COUNT(*) AS count
       FROM destinations d, json_each(d.tags) t
       GROUP BY t.value ORDER BY count DESC`,
    )
    .all();

  const budgets = db
    .prepare(
      "SELECT budget AS value, COUNT(*) AS count FROM destinations GROUP BY budget ORDER BY budget",
    )
    .all();

  res.json({ regions, styles, budgets, sorts: SORTS });
});

/* =========================================================
   Countries
   ========================================================= */

// GET /api/countries -> every country, with how many destinations it has
api.get("/countries", (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, COUNT(d.id) AS destination_count
       FROM countries c LEFT JOIN destinations d ON d.country_id = c.id
       GROUP BY c.id ORDER BY c.name COLLATE NOCASE`,
    )
    .all();

  res.json({
    items: rows.map((row) => ({
      ...toCountryDetails(row),
      destinationCount: row.destination_count,
    })),
  });
});

// GET /api/countries/:id -> one country plus all of its destinations
api.get("/countries/:id", (req, res) => {
  const row = db
    .prepare("SELECT * FROM countries WHERE id = ?")
    .get(String(req.params.id).toUpperCase());

  if (!row) {
    return res.status(404).json({ message: "Country not found." });
  }

  const destinations = db
    .prepare(
      `SELECT ${DESTINATION_COLUMNS}
       FROM destinations d LEFT JOIN countries c ON c.id = d.country_id
       WHERE d.country_id = ? ORDER BY d.popularity`,
    )
    .all(row.id);

  res.json({
    country: toCountryDetails(row),
    destinations: destinations.map(toDestination),
  });
});

/* =========================================================
   Weather (for a destination, or a country's capital)
   ========================================================= */

// GET /api/weather?destination=dubai  or  /api/weather?country=ARE
api.get("/weather", async (req, res, next) => {
  try {
    let place;

    if (req.query.destination) {
      const row = db
        .prepare(
          `SELECT d.id, d.name, d.lat, d.lon, c.code
           FROM destinations d LEFT JOIN countries c ON c.id = d.country_id
           WHERE d.id = ?`,
        )
        .get(String(req.query.destination));

      if (row) {
        place = {
          key: `d:${row.id}`,
          label: row.name,
          city: row.name,
          countryCode: (row.code ?? "").toUpperCase(),
          lat: row.lat,
          lon: row.lon,
        };
      }
    } else if (req.query.country) {
      const row = db
        .prepare("SELECT id, code, capital FROM countries WHERE id = ?")
        .get(String(req.query.country).toUpperCase());

      if (row?.capital) {
        // Use a destination's coordinates when the capital is one of ours.
        const known = db
          .prepare(
            "SELECT lat, lon FROM destinations WHERE country_id = ? AND name = ?",
          )
          .get(row.id, row.capital);

        place = {
          key: `c:${row.id}`,
          label: row.capital,
          city: row.capital,
          countryCode: row.code.toUpperCase(),
          lat: known?.lat,
          lon: known?.lon,
        };
      }
    }

    if (!place) {
      throw new UpstreamError("Weather is unavailable for this place.", 404);
    }

    res.json(await getWeather(place));
  } catch (err) {
    next(err);
  }
});

/* =========================================================
   Flights, hotels and news: thin cached proxies
   ========================================================= */

function pick(query, allowed) {
  return Object.fromEntries(
    allowed
      .filter((key) => query[key] != null && query[key] !== "")
      .map((key) => [key, String(query[key])]),
  );
}

function sendUpstream(res, result, fallbackMessage) {
  res
    .status(result.status)
    .json(result.data ?? { status: false, message: fallbackMessage });
}

const rapidOk = (data) => data && data.status !== false;

/* ---------- Flights: Google Flights first, Booking.com as the backup ---------- */

// Flight searches are slow (round trips can take 10 to 20 seconds).
const FLIGHT_TIMEOUT_MS = 40_000;

const isGood = (result) =>
  result.status === 200 && rapidOk(result.data) && !result.empty;

// Google Flights can answer 200 "Success" with no flights at all. That is
// treated as a miss, so the backup provider gets a chance and the empty
// answer is not cached.
const hasItineraries = (data) =>
  (data?.data?.itineraries?.topFlights?.length ?? 0) +
    (data?.data?.itineraries?.otherFlights?.length ?? 0) >
  0;

// Runs the primary provider; if it errors, times out or is rate-limited, runs
// the backup. The backup answers in the same shape the browser already reads.
// If both fail, the primary's error is what the user sees.
async function withBackup(primary, backup) {
  let first;
  let firstError;

  try {
    first = await primary();
    if (isGood(first)) return first;
  } catch (err) {
    firstError = err;
  }

  try {
    const second = await backup();
    if (isGood(second)) return second;
  } catch (err) {
    console.error("[flights] backup failed:", err);
  }

  if (firstError) throw firstError;
  return first;
}

// Booking.com airport hits -> the groups the browser expects:
// [{ title: "Tokyo, Japan", list: [{ id, type: "airport" }] }]
function toAirportGroups(items) {
  const groups = new Map();

  (Array.isArray(items) ? items : [])
    .filter((item) => item.type === "AIRPORT")
    .forEach((item) => {
      const title = [item.cityName || item.name, item.countryName]
        .filter(Boolean)
        .join(", ");
      // Group by country code: Booking.com spells some country names two ways.
      const key = `${item.cityName || item.name}|${item.country}`;

      if (!groups.has(key)) groups.set(key, { title, list: [] });
      groups.get(key).list.push({ id: item.id, type: "airport" });
    });

  return [...groups.values()];
}

async function backupAirports(query, hint) {
  const lookup = (text) =>
    rapidGet({
      host: hosts.flightsFallback,
      path: "/api/v1/flights/searchDestination",
      params: { query: text },
      ttlMs: 30 * DAY,
      isOk: rapidOk,
    });

  let result = await lookup(query);
  let groups = isGood(result) ? toAirportGroups(result.data.data) : [];

  // A city without its own airport (for example Kyoto) is found by the code
  // of the airport that serves it.
  if (groups.length === 0 && hint) {
    result = await lookup(hint);
    groups = isGood(result) ? toAirportGroups(result.data.data) : [];
  }

  if (!isGood(result)) return result;

  return {
    status: 200,
    data: { status: true, provider: "backup", data: groups },
  };
}

// Booking.com ids look like "HND.AIRPORT"; Google Flights ids are plain codes.
const toBookingId = (code) => (code.includes(".") ? code : `${code}.AIRPORT`);

const moneyToNumber = (money) =>
  money ? Math.round(Number(money.units) + Number(money.nanos) / 1e9) : null;

// One Booking.com offer -> the Google Flights itinerary shape. Only the
// outbound journey is listed, as with the primary provider.
function toItinerary(offer) {
  const outbound = offer.segments?.[0];
  const legs = outbound?.legs ?? [];
  const toTime = (value) => String(value).replace("T", " ");

  return {
    booking_token: offer.token,
    price: moneyToNumber(offer.priceBreakdown?.total),
    duration: { raw: Math.round((outbound?.totalTime ?? 0) / 60) },
    stops: Math.max(0, legs.length - 1),
    flights: legs.map((leg) => ({
      departure_airport: {
        airport_code: leg.departureAirport?.code,
        time: toTime(leg.departureTime),
      },
      arrival_airport: {
        airport_code: leg.arrivalAirport?.code,
        time: toTime(leg.arrivalTime),
      },
      airline: leg.carriersData?.[0]?.name,
      airline_logo: leg.carriersData?.[0]?.logo,
    })),
  };
}

async function backupFlights(query) {
  const firstCode = (list) => String(list ?? "").split(",")[0];

  const params = {
    fromId: toBookingId(firstCode(query.departure_id)),
    toId: toBookingId(firstCode(query.arrival_id)),
    departDate: query.outbound_date,
    adults: query.adults || "1",
    cabinClass: query.travel_class || "ECONOMY",
    currency_code: query.currency || "USD",
    sort: "CHEAPEST",
    pageNo: "1",
  };

  if (query.return_date) params.returnDate = query.return_date;

  const result = await rapidGet({
    host: hosts.flightsFallback,
    path: "/api/v1/flights/searchFlights",
    params,
    ttlMs: 12 * HOUR,
    isOk: rapidOk,
    timeoutMs: FLIGHT_TIMEOUT_MS,
  });

  if (!isGood(result)) return result;

  const offers = result.data.data?.flightOffers ?? [];

  return {
    status: 200,
    data: {
      status: true,
      provider: "backup",
      data: { itineraries: { topFlights: offers.map(toItinerary), otherFlights: [] } },
    },
  };
}

// Airport lookups rarely change, so they are cached for 30 days.
api.get("/flights/airports", async (req, res, next) => {
  try {
    const result = await withBackup(
      () =>
        rapidGet({
          host: hosts.flights,
          path: "/api/v1/searchAirport",
          params: pick(req.query, ["query"]),
          ttlMs: 30 * DAY,
          isOk: rapidOk,
        }),
      () => backupAirports(String(req.query.query ?? ""), req.query.hint),
    );
    sendUpstream(res, result, "Airport search is unavailable.");
  } catch (err) {
    next(err);
  }
});

api.get("/flights/search", async (req, res, next) => {
  try {
    const result = await withBackup(
      async () => {
        const result = await rapidGet({
          host: hosts.flights,
          path: "/api/v1/searchFlights",
          params: pick(req.query, [
            "departure_id",
            "arrival_id",
            "outbound_date",
            "return_date",
            "travel_class",
            "adults",
            "show_hidden",
            "currency",
            "language_code",
            "country_code",
          ]),
          ttlMs: 12 * HOUR,
          isOk: (data) => rapidOk(data) && hasItineraries(data),
          timeoutMs: FLIGHT_TIMEOUT_MS,
        });

        return { ...result, empty: !hasItineraries(result.data) };
      },
      () => backupFlights(req.query),
    );
    sendUpstream(res, result, "Flight search is unavailable.");
  } catch (err) {
    next(err);
  }
});

api.get("/hotels/destinations", async (req, res, next) => {
  try {
    const result = await rapidGet({
      host: hosts.booking,
      path: "/api/v1/hotels/searchDestination",
      params: pick(req.query, ["query"]),
      ttlMs: 30 * DAY,
      isOk: rapidOk,
    });
    sendUpstream(res, result, "Hotel search is unavailable.");
  } catch (err) {
    next(err);
  }
});

api.get("/hotels/search", async (req, res, next) => {
  try {
    const result = await rapidGet({
      host: hosts.booking,
      path: "/api/v1/hotels/searchHotels",
      params: pick(req.query, [
        "dest_id",
        "search_type",
        "arrival_date",
        "departure_date",
        "adults",
        "room_qty",
        "currency_code",
        "languagecode",
      ]),
      ttlMs: 12 * HOUR,
      isOk: rapidOk,
    });
    sendUpstream(res, result, "Hotel search is unavailable.");
  } catch (err) {
    next(err);
  }
});

api.get("/news/reuters", async (req, res, next) => {
  try {
    const keyword = String(req.query.keyword ?? "").trim();
    const page = intParam(req.query.page, { min: 1, max: 50, fallback: 1 });
    const size = intParam(req.query.pageSize, { min: 1, max: 50, fallback: 20 });

    if (!keyword) throw new UpstreamError("A keyword is required.", 400);

    const result = await rapidGet({
      host: hosts.reuters,
      path: `/get-articles-by-keyword-name/${encodeURIComponent(keyword)}/${page}/${size}`,
      ttlMs: 6 * HOUR,
      isOk: (data) => Array.isArray(data?.articles),
    });
    sendUpstream(res, result, "Unable to retrieve news right now.");
  } catch (err) {
    next(err);
  }
});

api.get("/news/google", async (req, res, next) => {
  try {
    const keyword = String(req.query.keyword ?? "").trim();

    if (!keyword) throw new UpstreamError("A keyword is required.", 400);

    const result = await rapidGet({
      host: hosts.googleNews,
      path: "/search",
      params: { keyword: `${keyword} tourism travel`, lr: "en-US" },
      ttlMs: 6 * HOUR,
      isOk: (data) => Array.isArray(data?.items),
    });
    sendUpstream(res, result, "Unable to retrieve Google News right now.");
  } catch (err) {
    next(err);
  }
});

/* ---------- Health ---------- */

api.get("/health", (req, res) => {
  const counts = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM countries) AS countries,
              (SELECT COUNT(*) FROM destinations) AS destinations,
              (SELECT COUNT(*) FROM destinations WHERE image_url IS NOT NULL) AS photos`,
    )
    .get();

  res.json({ ok: true, ...counts });
});
