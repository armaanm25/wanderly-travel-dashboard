import { fetchJson } from "./http";

const CURRENCY = "USD";

// The server holds the RapidAPI key and caches every response.
const ROUTES = {
  "/api/v1/hotels/searchDestination": "/api/hotels/destinations",
  "/api/v1/hotels/searchHotels": "/api/hotels/search",
};

async function bookingGet(path, params, signal) {
  const { response, data } = await fetchJson(
    `${ROUTES[path]}?${new URLSearchParams(params)}`,
    { signal },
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

  return {
    destId: match.dest_id,
    searchType: String(match.search_type).toUpperCase(),
    label: match.label || match.name,
  };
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

  const data = await bookingGet("/api/v1/hotels/searchHotels", params, signal);

  return {
    destination: destination.label,
    hotels: (data?.hotels ?? []).map((item) =>
      normalizeHotel(item, { checkIn, checkOut, adults, city }),
    ),
  };
}

export const BOOKING_CURRENCY = CURRENCY;
