import { fetchJson } from "./http";

const API_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const BOOKING_HOST =
  import.meta.env.VITE_RAPIDAPI_BOOKING_HOST || "booking-com15.p.rapidapi.com";

const CURRENCY = "USD";

// The plan behind this API allows very few requests per month, so place
// lookups are cached for good and search results for a few hours.
const PLACE_CACHE_PREFIX = "wanderly-booking-place:";
const RESULT_CACHE_PREFIX = "wanderly-booking-result:";
const RESULT_TTL_MS = 12 * 60 * 60 * 1000;

function cacheGet(key, ttl) {
  try {
    const cached = JSON.parse(localStorage.getItem(key));

    if (cached && (ttl == null || Date.now() - cached.savedAt < ttl)) {
      return cached.value;
    }
  } catch {
    return null;
  }

  return null;
}

function cacheSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), value }));
  } catch {
    return;
  }
}

async function bookingGet(path, params, signal) {
  if (!API_KEY) {
    throw new Error("RapidAPI key is missing.");
  }

  const { response, data } = await fetchJson(
    `https://${BOOKING_HOST}${path}?${new URLSearchParams(params)}`,
    {
      headers: {
        "x-rapidapi-key": API_KEY,
        "x-rapidapi-host": BOOKING_HOST,
      },
      signal,
    },
  );

  if (response.status === 429) {
    throw new Error(
      "The Booking.com request limit has been reached. Try again later.",
    );
  }

  if (!response.ok || !data || data.status === false) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Booking.com is unavailable right now.",
    );
  }

  return data.data;
}

/* ---------- Places ---------- */

async function resolveHotelDestination(city, countryName, signal) {
  const cacheKey = `${PLACE_CACHE_PREFIX}hotel:${city}|${countryName}`;
  const cached = cacheGet(cacheKey);

  if (cached) return cached;

  const results = await bookingGet(
    "/api/v1/hotels/searchDestination",
    { query: city },
    signal,
  );

  const cities = (results ?? []).filter((item) => item.search_type === "city");

  const match =
    cities.find((item) => item.country === countryName) ??
    cities[0] ??
    results?.[0];

  if (!match) {
    throw new Error(`No hotel destination found for ${city}.`);
  }

  const place = {
    destId: match.dest_id,
    searchType: String(match.search_type).toUpperCase(),
    label: match.label || match.name,
  };

  cacheSet(cacheKey, place);

  return place;
}

/* ---------- Hotels ---------- */

function nightsBetween(checkIn, checkOut) {
  const msPerDay = 24 * 60 * 60 * 1000;

  return Math.max(
    1,
    Math.round((new Date(checkOut) - new Date(checkIn)) / msPerDay),
  );
}

function normalizeHotel(item, { checkIn, checkOut, adults, city }) {
  const property = item.property;
  const nights = nightsBetween(checkIn, checkOut);
  const total = property.priceBreakdown?.grossPrice?.value ?? null;

  const bookingUrl = `https://www.booking.com/searchresults.html?${new URLSearchParams(
    {
      ss: `${property.name}, ${city}`,
      checkin: checkIn,
      checkout: checkOut,
      group_adults: String(adults),
      no_rooms: "1",
    },
  )}`;

  return {
    id: String(item.hotel_id ?? property.id),
    name: property.name,
    photo: property.photoUrls?.[1] ?? property.photoUrls?.[0] ?? "",
    stars: property.propertyClass || property.accuratePropertyClass || 0,
    score: property.reviewScore || null,
    scoreWord: property.reviewScoreWord || "",
    reviewCount: property.reviewCount || 0,
    total,
    perNight: total == null ? null : total / nights,
    nights,
    url: bookingUrl,
  };
}

export async function searchHotels(
  { city, countryName, checkIn, checkOut, adults },
  signal,
) {
  const destination = await resolveHotelDestination(city, countryName, signal);

  const params = {
    dest_id: destination.destId,
    search_type: destination.searchType,
    arrival_date: checkIn,
    departure_date: checkOut,
    adults: String(adults),
    room_qty: "1",
    currency_code: CURRENCY,
    languagecode: "en-us",
  };

  const cacheKey = `${RESULT_CACHE_PREFIX}hotels:${JSON.stringify(params)}`;
  const cached = cacheGet(cacheKey, RESULT_TTL_MS);

  if (cached) return cached;

  const data = await bookingGet("/api/v1/hotels/searchHotels", params, signal);

  const result = {
    destination: destination.label,
    hotels: (data?.hotels ?? []).map((item) =>
      normalizeHotel(item, { checkIn, checkOut, adults, city }),
    ),
  };

  cacheSet(cacheKey, result);

  return result;
}

export const BOOKING_CURRENCY = CURRENCY;
