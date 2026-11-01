import { fetchJson } from "./http";

const API_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const FLIGHTS_HOST =
  import.meta.env.VITE_RAPIDAPI_GOOGLE_FLIGHTS_HOST ||
  "google-flights2.p.rapidapi.com";

const CURRENCY = "USD";
const MAX_AIRPORTS_PER_PLACE = 3;

// Airport lookups are cached for good and search results for a few hours to
// stay well inside the plan's monthly request limit.
const PLACE_CACHE_PREFIX = "wanderly-flights-place:";
const RESULT_CACHE_PREFIX = "wanderly-flights-result:";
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

async function flightsGet(path, params, signal) {
  if (!API_KEY) {
    throw new Error("RapidAPI key is missing.");
  }

  const { response, data } = await fetchJson(
    `https://${FLIGHTS_HOST}${path}?${new URLSearchParams(params)}`,
    {
      headers: {
        "x-rapidapi-key": API_KEY,
        "x-rapidapi-host": FLIGHTS_HOST,
      },
      signal,
    },
  );

  if (response.status === 429) {
    throw new Error(
      "The flight search request limit has been reached. Try again later.",
    );
  }

  if (!response.ok || !data || data.status === false) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "Flight search is unavailable right now.",
    );
  }

  return data.data;
}

// Turns "New York" into { codes: ["JFK", "LGA", "EWR"], name: "New York" }.
async function resolvePlace(query, countryName, signal) {
  const cacheKey = `${PLACE_CACHE_PREFIX}${query.toLowerCase()}|${countryName ?? ""}`;
  const cached = cacheGet(cacheKey);

  if (cached) return cached;

  const groups = await flightsGet("/api/v1/searchAirport", { query }, signal);

  const group =
    (countryName &&
      groups?.find((item) => item.title?.includes(countryName))) ||
    groups?.[0];

  const codes = (group?.list ?? [])
    .filter((item) => item.type === "airport")
    .slice(0, MAX_AIRPORTS_PER_PLACE)
    .map((item) => item.id);

  if (!group || codes.length === 0) {
    throw new Error(`No airport found for “${query}”.`);
  }

  const place = { codes, name: group.title };

  cacheSet(cacheKey, place);

  return place;
}

function normalizeOffer(itinerary, index) {
  const legs = itinerary.flights ?? [];
  const first = legs[0];
  const last = legs[legs.length - 1];

  return {
    id: itinerary.booking_token || itinerary.next_token || String(index),
    price: itinerary.price,
    departure: first.departure_airport.time.replace(" ", "T"),
    arrival: last.arrival_airport.time.replace(" ", "T"),
    fromCode: first.departure_airport.airport_code,
    toCode: last.arrival_airport.airport_code,
    durationMinutes: itinerary.duration?.raw ?? null,
    stops: itinerary.stops ?? Math.max(0, legs.length - 1),
    via: legs.slice(0, -1).map((leg) => leg.arrival_airport.airport_code),
    airlines: [...new Set(legs.map((leg) => leg.airline).filter(Boolean))],
    logo: itinerary.airline_logo || first.airline_logo || "",
  };
}

export async function searchFlights(
  { from, destinationCity, countryName, departDate, returnDate, adults },
  signal,
) {
  const origin = await resolvePlace(from, undefined, signal);
  const destination = await resolvePlace(destinationCity, countryName, signal);

  const params = {
    departure_id: origin.codes.join(","),
    arrival_id: destination.codes.join(","),
    outbound_date: departDate,
    travel_class: "ECONOMY",
    adults: String(adults),
    show_hidden: "1",
    currency: CURRENCY,
    language_code: "en-US",
    country_code: "US",
  };

  if (returnDate) {
    params.return_date = returnDate;
  }

  const cacheKey = `${RESULT_CACHE_PREFIX}${JSON.stringify(params)}`;
  const cached = cacheGet(cacheKey, RESULT_TTL_MS);

  if (cached) return cached;

  const data = await flightsGet("/api/v1/searchFlights", params, signal);

  const itineraries = [
    ...(data?.itineraries?.topFlights ?? []),
    ...(data?.itineraries?.otherFlights ?? []),
  ];

  const googleFlightsUrl = `https://www.google.com/travel/flights?${new URLSearchParams(
    {
      q: `Flights to ${destination.codes.join(",")} from ${origin.codes.join(",")} on ${departDate}${
        returnDate ? ` through ${returnDate}` : ""
      }`,
    },
  )}`;

  const result = {
    origin: origin.name,
    destination: destination.name,
    roundTrip: Boolean(returnDate),
    googleFlightsUrl,
    offers: itineraries
      .filter((itinerary) => itinerary.price && itinerary.flights?.length)
      .map(normalizeOffer)
      .sort((a, b) => a.price - b.price),
  };

  cacheSet(cacheKey, result);

  return result;
}
