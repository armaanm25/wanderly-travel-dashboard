// Every call to a third-party API goes through this file, so the API keys
// live only on the server and never reach the browser.
import { cacheGet, cacheSet } from "./db.js";

// Accepts the new names (REST_COUNTRIES_API_KEY) and the old VITE_ ones.
export function env(name, fallback = "") {
  return process.env[name] || process.env[`VITE_${name}`] || fallback;
}

export const keys = {
  get restCountries() {
    return env("REST_COUNTRIES_API_KEY");
  },
  get openWeather() {
    return env("OPENWEATHER_API_KEY");
  },
  get rapidApi() {
    return env("RAPIDAPI_KEY");
  },
};

export const hosts = {
  get weather13() {
    return env("RAPIDAPI_WEATHER_HOST", "open-weather13.p.rapidapi.com");
  },
  get weather167() {
    return env("RAPIDAPI_WEATHER167_HOST", "weather-api167.p.rapidapi.com");
  },
  get reuters() {
    return env(
      "RAPIDAPI_NEWS_HOST",
      "reuters-business-and-financial-news.p.rapidapi.com",
    );
  },
  get googleNews() {
    return env("RAPIDAPI_GOOGLE_NEWS_HOST", "google-news13.p.rapidapi.com");
  },
  get booking() {
    return env("RAPIDAPI_BOOKING_HOST", "booking-com15.p.rapidapi.com");
  },
  get flights() {
    return env("RAPIDAPI_GOOGLE_FLIGHTS_HOST", "google-flights2.p.rapidapi.com");
  },
  // Backup for flights: a Booking.com API that serves /api/v1/flights/*.
  // Defaults to the Booking.com host the hotel search already uses.
  get flightsFallback() {
    return env("RAPIDAPI_FLIGHTS_FALLBACK_HOST") || this.booking;
  },
};

export class UpstreamError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

const TIMEOUT_MS = 15_000;

export async function fetchJson(url, headers = {}, timeoutMs = TIMEOUT_MS) {
  let response;

  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw new UpstreamError(
      err.name === "TimeoutError"
        ? "The data provider took too long to respond."
        : "The data provider could not be reached.",
      504,
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { status: response.status, ok: response.ok, data };
}

export function rapidHeaders(host) {
  if (!keys.rapidApi) {
    throw new UpstreamError("RapidAPI key is missing on the server.", 500);
  }

  return { "x-rapidapi-key": keys.rapidApi, "x-rapidapi-host": host };
}

// Calls a RapidAPI endpoint, caching successful responses in SQLite.
// Returns { status, data } exactly as the provider sent it, so the
// browser-side code can keep its existing parsing.
export async function rapidGet({ host, path, params, ttlMs, isOk, timeoutMs }) {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  const url = `https://${host}${path}${query}`;
  const cacheKey = `rapid:${host}${path}${query}`;

  const cached = cacheGet(cacheKey);

  if (cached !== undefined) {
    return { status: 200, data: cached, cached: true };
  }

  const result = await fetchJson(url, rapidHeaders(host), timeoutMs);
  const good = result.ok && (isOk ? isOk(result.data) : true);

  if (good) {
    cacheSet(cacheKey, result.data, ttlMs);
  }

  return { status: result.status, data: result.data, cached: false };
}

/* =========================================================
   Weather: three sources, cross-checked
   ========================================================= */

function toReading(data) {
  return {
    city: data.name,
    temperature: Math.round(data.main.temp),
    feelsLike: Math.round(data.main.feels_like),
    condition: data.weather?.[0]?.main ?? "",
    description: data.weather?.[0]?.description ?? "",
    icon: data.weather?.[0]?.icon ?? "",
    humidity: data.main.humidity,
    windSpeed: data.wind?.speed ?? 0,
    timezoneOffset: typeof data.timezone === "number" ? data.timezone : null,
  };
}

async function openWeather({ lat, lon, city, countryCode }) {
  if (!keys.openWeather) {
    throw new UpstreamError("OpenWeatherMap key is missing on the server.", 500);
  }

  const location =
    lat != null && lon != null
      ? { lat: String(lat), lon: String(lon) }
      : { q: `${city},${countryCode}` };

  const params = new URLSearchParams({
    ...location,
    appid: keys.openWeather,
    units: "metric",
  });

  const { ok, data } = await fetchJson(
    `https://api.openweathermap.org/data/2.5/weather?${params}`,
  );

  if (!ok || !data?.main) {
    throw new UpstreamError(data?.message || "OpenWeather is unavailable.");
  }

  return toReading(data);
}

// open-weather13 answers in °F and mph.
async function weather13({ city, countryCode }) {
  const host = hosts.weather13;
  const params = new URLSearchParams({ city: `${city},${countryCode}`, lang: "EN" });
  const { ok, data } = await fetchJson(
    `https://${host}/city?${params}`,
    rapidHeaders(host),
  );

  if (!ok || !data?.main) {
    throw new UpstreamError(data?.message || "Weather source unavailable.");
  }

  const toCelsius = (f) => (f - 32) * (5 / 9);

  return toReading({
    ...data,
    main: {
      ...data.main,
      temp: toCelsius(data.main.temp),
      feels_like: toCelsius(data.main.feels_like),
    },
    wind: { ...data.wind, speed: (data.wind?.speed ?? 0) * 0.44704 },
  });
}

// weather-api167 answers in Kelvin and m/s.
async function weather167({ city, countryCode }) {
  const host = hosts.weather167;
  const params = new URLSearchParams({ place: `${city},${countryCode}` });
  const { ok, data } = await fetchJson(
    `https://${host}/api/weather/current?${params}`,
    rapidHeaders(host),
  );

  if (!ok || !data?.main) {
    throw new UpstreamError(data?.message || "Weather source unavailable.");
  }

  return toReading({
    name: data.name,
    main: {
      temp: data.main.temprature - 273.15,
      feels_like: data.main.temprature_feels_like - 273.15,
      humidity: data.main.humidity,
    },
    weather: data.weather,
    wind: { speed: data.wind?.speed },
  });
}

const FIELDS = ["temperature", "feelsLike", "humidity", "windSpeed"];

function mergeReadings(readings) {
  const [primary] = readings;
  const merged = { ...primary };
  let differed = false;

  FIELDS.forEach((field) => {
    const values = readings.map((reading) => reading[field]);
    const agree = values.every(
      (value) => Math.round(value) === Math.round(values[0]),
    );

    if (!agree) {
      differed = true;
      const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
      merged[field] =
        field === "windSpeed" ? Math.round(mean * 10) / 10 : Math.round(mean);
    }
  });

  return {
    ...merged,
    sourceStatus: differed ? "averaged" : "verified",
    sourceCount: readings.length,
  };
}

const WEATHER_TTL_MS = 20 * 60 * 1000;

// place: { key, label, city, countryCode, lat, lon }
export async function getWeather(place) {
  const cacheKey = `weather:${place.key}`;
  const cached = cacheGet(cacheKey);

  if (cached) return { ...cached, cached: true };

  const results = await Promise.allSettled([
    openWeather(place),
    weather13(place),
    weather167(place),
  ]);

  const readings = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  if (readings.length === 0) {
    throw results[0].reason;
  }

  const reading =
    readings.length === 1
      ? { ...readings[0], sourceStatus: "single", sourceCount: 1 }
      : mergeReadings(readings);

  // Show the place we asked about, not the weather station's name.
  const result = {
    ...reading,
    city: place.label,
    timezoneOffset:
      readings.find((r) => r.timezoneOffset != null)?.timezoneOffset ?? null,
  };

  cacheSet(cacheKey, result, WEATHER_TTL_MS);

  return result;
}
