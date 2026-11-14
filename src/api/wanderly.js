// Client for Wanderly's own backend (server/). The browser never talks to
// third-party APIs directly, so no API keys are shipped to it.
import { fetchJson } from "./http";

export async function apiGet(path, params, signal) {
  const search = params
    ? `?${new URLSearchParams(
        Object.entries(params).filter(
          ([, value]) => value !== undefined && value !== null && value !== "",
        ),
      )}`
    : "";

  const { response, data } = await fetchJson(`/api${path}${search}`, { signal });

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        (response.status === 429
          ? "The request limit has been reached. Try again later."
          : `The Wanderly server returned an error (${response.status}).`),
    );
    error.status = response.status;
    throw error;
  }

  if (data == null) {
    throw new Error("The Wanderly server returned an empty response.");
  }

  return data;
}

// { items, total, page, pageSize, totalPages }
export function fetchDestinations(filters, signal) {
  return apiGet("/destinations", filters, signal);
}

// { destination, related }
export function fetchDestination(id, signal) {
  return apiGet(`/destinations/${encodeURIComponent(id)}`, null, signal);
}

// { regions, styles, budgets, sorts }
export function fetchFilters(signal) {
  return apiGet("/filters", null, signal);
}

// { country, destinations }
export function fetchCountry(id, signal) {
  return apiGet(`/countries/${encodeURIComponent(id)}`, null, signal);
}

// Pass { destination: id } or { country: alpha3 }.
export function fetchWeather(place, signal) {
  return apiGet("/weather", place, signal);
}
