import { isTourismRelated } from "../utils/tourism";
import { fetchJson } from "./http";

const API_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const NEWS_HOST =
  import.meta.env.VITE_RAPIDAPI_NEWS_HOST ||
  "reuters-business-and-financial-news.p.rapidapi.com";

const REUTERS_URL = "https://www.reuters.com";
// Reuters is searched by tag, so tourism filtering happens on our side. Fetch
// big pages and keep going until enough relevant stories turn up.
const PAGE_SIZE = 20;
const TARGET_MATCHES = 6;
const MAX_PAGES_PER_LOAD = 3;

// The API returns HTML entities, inline links and zero-width characters.
function cleanText(value = "") {
  const text = new DOMParser().parseFromString(value, "text/html").body
    .textContent;

  return text.replace(/[\u200b-\u200f\u2060\ufeff]/g, "").trim();
}

function parseBlocks(raw) {
  let blocks;

  try {
    blocks = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return [];
  }

  if (!Array.isArray(blocks)) return [];

  return blocks
    .map((block) => {
      if (block.type === "paragraph" || block.type === "header") {
        return { type: block.type, text: cleanText(block.content) };
      }

      if (block.type === "list") {
        return {
          type: "list",
          items: (block.items ?? [])
            .map((item) => cleanText(item.content))
            .filter(Boolean),
        };
      }

      return null;
    })
    .filter((block) => block && (block.text || block.items?.length));
}

function normalizeArticle(article) {
  const published = article.publishedAt?.date
    ? new Date(`${article.publishedAt.date.slice(0, 19).replace(" ", "T")}Z`)
    : null;

  return {
    id: String(article.articlesId),
    source: "reuters",
    publisher: "Reuters",
    title: cleanText(article.articlesName),
    summary: cleanText(article.articlesShortDescription),
    blocks: parseBlocks(article.articlesDescription),
    minutesToRead: Number(article.minutesToRead) || null,
    publishedAt:
      published && !Number.isNaN(published.getTime()) ? published : null,
    image:
      article.files?.find((file) => file.contentType === "image")?.urlCdn ??
      "",
    url: article.urlSupplier ? `${REUTERS_URL}${article.urlSupplier}` : "",
  };
}

async function fetchNewsPage(keyword, page, signal) {
  if (!API_KEY) {
    throw new Error("RapidAPI key is missing.");
  }

  if (!keyword) {
    throw new Error("No location to search news for.");
  }

  const { response, data } = await fetchJson(
    `https://${NEWS_HOST}/get-articles-by-keyword-name/${encodeURIComponent(keyword)}/${page}/${PAGE_SIZE}`,
    {
      headers: {
        "x-rapidapi-key": API_KEY,
        "x-rapidapi-host": NEWS_HOST,
      },
      signal,
    },
  );

  if (!response.ok || !Array.isArray(data?.articles)) {
    throw new Error(data?.message || "Unable to retrieve news right now.");
  }

  return {
    articles: data.articles.map(normalizeArticle),
    totalPages: data.allPages ?? 0,
  };
}

export async function fetchTourismNews(keyword, startPage, signal) {
  const articles = [];
  let page = startPage;
  let totalPages = 0;

  while (page - startPage < MAX_PAGES_PER_LOAD) {
    const result = await fetchNewsPage(keyword, page, signal);

    totalPages = result.totalPages;
    articles.push(...result.articles.filter(isTourismRelated));

    if (articles.length >= TARGET_MATCHES || page >= totalPages) break;

    page += 1;
  }

  return { articles, lastPage: Math.min(page, totalPages), totalPages };
}
