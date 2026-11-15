import { fetchJson } from "./http";

const CURRENCY = "USD";
const MAX_AIRPORTS_PER_PLACE = 3;

// The server holds the RapidAPI key and caches every response.
const ROUTES = {
  "/api/v1/searchAirport": "/api/flights/airports",
  "/api/v1/searchFlights": "/api/flights/search",
};

async function flightsGet(path, params, signal) {
  const { response, data } = await fetchJson(
    `${ROUTES[path]}?${new URLSearchParams(params)}`,
    { signal },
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

  // `backup` is true when the server had to use the backup provider.
  return { payload: data.data, backup: data.provider === "backup" };
}

// Turns "New York" into { codes: ["JFK", "LGA", "EWR"], name: "New York" }.
// `airportHint` is the code of a nearby airport, for cities without their own.
async function resolvePlace(query, countryName, signal, airportHint = "") {
  const params = airportHint ? { query, hint: airportHint } : { query };
  const { payload: groups, backup } = await flightsGet(
    "/api/v1/searchAirport",
    params,
    signal,
  );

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

  return { codes, name: group.title, backup };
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
  { from, destinationCity, countryName, airportHint, departDate, returnDate, adults },
  signal,
) {
  const origin = await resolvePlace(from, undefined, signal);
  const destination = await resolvePlace(
    destinationCity,
    countryName,
    signal,
    airportHint,
  );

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

  const { payload: data, backup } = await flightsGet(
    "/api/v1/searchFlights",
    params,
    signal,
  );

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
    usedBackup: backup || origin.backup || destination.backup,
    googleFlightsUrl,
    offers: itineraries
      .filter((itinerary) => itinerary.price && itinerary.flights?.length)
      .map(normalizeOffer)
      .sort((a, b) => a.price - b.price),
  };

  return result;
}
