import { isTourismRelated } from "../utils/tourism";
import { fetchJson } from "./http";

const API_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const GOOGLE_NEWS_HOST =
  import.meta.env.VITE_RAPIDAPI_GOOGLE_NEWS_HOST ||
  "google-news13.p.rapidapi.com";

// The plan behind this API allows very few requests, so results are cached.
const CACHE_PREFIX = "wanderly-google-news-tourism:";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function readCache(keyword) {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_PREFIX + keyword));

    if (cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
      return cached.items.map((item) => ({
        ...item,
        publishedAt: item.publishedAt ? new Date(item.publishedAt) : null,
      }));
    }
  } catch {
    return null;
  }

  return null;
}

function writeCache(keyword, items) {
  try {
    localStorage.setItem(
      CACHE_PREFIX + keyword,
      JSON.stringify({ savedAt: Date.now(), items }),
    );
  } catch {
    return;
  }
}

function normalizeItem(item) {
  const published = new Date(Number(item.timestamp));

  return {
    id: item.newsUrl,
    source: "google",
    title: item.title ?? "",
    summary: item.snippet ?? "",
    publisher: item.publisher ?? "",
    publishedAt: Number.isNaN(published.getTime()) ? null : published,
    image: item.images?.thumbnailProxied || item.images?.thumbnail || "",
    url: item.newsUrl ?? "",
    blocks: [],
    minutesToRead: null,
  };
}

export async function fetchGoogleNews(keyword, signal) {
  if (!API_KEY) {
    throw new Error("RapidAPI key is missing.");
  }

  if (!keyword) {
    throw new Error("No location to search news for.");
  }

  const cached = readCache(keyword);

  if (cached) return cached;

  const params = new URLSearchParams({
    keyword: `${keyword} tourism travel`,
    lr: "en-US",
  });

  const { response, data } = await fetchJson(
    `https://${GOOGLE_NEWS_HOST}/search?${params}`,
    {
      headers: {
        "x-rapidapi-key": API_KEY,
        "x-rapidapi-host": GOOGLE_NEWS_HOST,
      },
      signal,
    },
  );

  if (!response.ok || !Array.isArray(data?.items)) {
    throw new Error(
      response.status === 429
        ? "Google News request limit reached. Try again later."
        : data?.message || "Unable to retrieve Google News right now.",
    );
  }

  const items = data.items
    .map(normalizeItem)
    .filter((item) => item.url && isTourismRelated(item));

  writeCache(keyword, items);

  return items;
}
