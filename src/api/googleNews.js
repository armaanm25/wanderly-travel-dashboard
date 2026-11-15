import { isTourismRelated } from "../utils/tourism";
import { fetchJson } from "./http";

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

// `qualifier` (for example the country) narrows an ambiguous place name.
export async function fetchGoogleNews(keyword, signal, qualifier = "") {
  if (!keyword) {
    throw new Error("No location to search news for.");
  }

  // The server adds "tourism travel" to the search and caches the result.
  const { response, data } = await fetchJson(
    `/api/news/google?${new URLSearchParams({
      keyword: qualifier ? `${keyword} ${qualifier}` : keyword,
    })}`,
    { signal },
  );

  if (!response.ok || !Array.isArray(data?.items)) {
    throw new Error(
      response.status === 429
        ? "Google News request limit reached. Try again later."
        : data?.message || "Unable to retrieve Google News right now.",
    );
  }

  return data.items
    .map(normalizeItem)
    .filter((item) => item.url && isTourismRelated(item));
}
