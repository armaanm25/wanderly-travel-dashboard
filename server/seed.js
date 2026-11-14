import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { db, getMeta, normalizeText, setMeta, transaction } from "./db.js";
import { fetchJson, keys } from "./upstream.js";

const SEED_FILE = join(
  dirname(fileURLToPath(import.meta.url)),
  "data",
  "destinations.json",
);

const COUNTRY_SYNC_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
const IMAGE_RECHECK_MS = 30 * 24 * 60 * 60 * 1000;

const log = (...args) => console.log("[seed]", ...args);

/* =========================================================
   Countries: REST Countries -> countries table
   ========================================================= */

function languageName(language) {
  if (typeof language === "string") return language;
  if (!language || typeof language !== "object") return "";

  const candidates = [
    language.english_name,
    language.common_name,
    language.name,
    language.names?.english?.common,
    language.names?.common,
    language.name?.common,
    language.name?.official,
  ];

  return (
    candidates.find((value) => typeof value === "string" && value.trim()) || ""
  );
}

function toCountryRow(country) {
  const alpha2 = country.codes?.alpha_2?.toLowerCase() ?? "";
  const alpha3 = country.codes?.alpha_3;
  const name = country.names?.common;

  if (!alpha3 || !name) return null;

  const currency = Object.values(country.currencies ?? {})[0];
  const rawLanguages = Array.isArray(country.languages)
    ? country.languages
    : Object.values(country.languages ?? {});
  const languages = rawLanguages.map(languageName).filter(Boolean);
  const capital = country.capitals?.[0]?.name ?? null;

  return {
    id: alpha3,
    code: alpha2,
    name,
    official_name: country.names?.official ?? null,
    capital,
    region: country.region ?? null,
    subregion: country.subregion ?? null,
    population: country.population ?? 0,
    currency: currency?.name ?? null,
    languages: JSON.stringify(languages),
    flag: country.flag?.emoji ?? null,
    flag_url:
      country.flag?.url_svg ||
      country.flag?.url_png ||
      (alpha2 ? `https://flags.restcountries.com/v5/svg/${alpha2}.svg` : null),
    search_text: normalizeText(
      name,
      country.names?.official,
      capital,
      country.region,
      country.subregion,
    ),
  };
}

async function fetchAllCountries() {
  if (!keys.restCountries) {
    throw new Error("REST Countries key is missing on the server.");
  }

  const records = [];
  let offset = 0;

  for (let page = 0; page < 10; page += 1) {
    const params = new URLSearchParams({ limit: "100", offset: String(offset) });
    const { ok, status, data } = await fetchJson(
      `https://api.restcountries.com/countries/v5?${params}`,
      { Authorization: `Bearer ${keys.restCountries}` },
    );

    if (!ok) {
      throw new Error(
        data?.errors?.[0]?.message || `REST Countries returned ${status}.`,
      );
    }

    const objects = data?.data?.objects ?? [];
    records.push(...objects);
    offset += objects.length;

    if (data?.data?.meta?.more !== true || objects.length === 0) break;
  }

  return records;
}

export async function syncCountries({ force = false } = {}) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM countries").get().n;
  const lastSync = Number(getMeta("countries_synced_at") || 0);

  if (!force && count > 0 && Date.now() - lastSync < COUNTRY_SYNC_INTERVAL_MS) {
    return { skipped: true, count };
  }

  const rows = (await fetchAllCountries()).map(toCountryRow).filter(Boolean);

  const upsert = db.prepare(`
    INSERT INTO countries (id, code, name, official_name, capital, region, subregion,
      population, currency, languages, flag, flag_url, search_text)
    VALUES (:id, :code, :name, :official_name, :capital, :region, :subregion,
      :population, :currency, :languages, :flag, :flag_url, :search_text)
    ON CONFLICT(id) DO UPDATE SET
      code = excluded.code, name = excluded.name, official_name = excluded.official_name,
      capital = excluded.capital, region = excluded.region, subregion = excluded.subregion,
      population = excluded.population, currency = excluded.currency,
      languages = excluded.languages, flag = excluded.flag, flag_url = excluded.flag_url,
      search_text = excluded.search_text
  `);

  transaction(() => rows.forEach((row) => upsert.run(row)));
  setMeta("countries_synced_at", Date.now());
  log(`countries synced: ${rows.length}`);

  return { skipped: false, count: rows.length };
}

/* =========================================================
   Destinations: destinations.json -> destinations table
   ========================================================= */

export function seedDestinations() {
  const items = JSON.parse(readFileSync(SEED_FILE, "utf8"));

  const upsert = db.prepare(`
    INSERT INTO destinations (id, name, country_id, lat, lon, airport, tags, best_months,
      budget, blurb, aliases, wiki_title, popularity, search_text)
    VALUES (:id, :name, :country_id, :lat, :lon, :airport, :tags, :best_months,
      :budget, :blurb, :aliases, :wiki_title, :popularity, :search_text)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, country_id = excluded.country_id, lat = excluded.lat,
      lon = excluded.lon, airport = excluded.airport, tags = excluded.tags,
      best_months = excluded.best_months, budget = excluded.budget,
      blurb = excluded.blurb, aliases = excluded.aliases,
      popularity = excluded.popularity, search_text = excluded.search_text,
      image_checked_at = CASE WHEN destinations.wiki_title IS excluded.wiki_title
        THEN destinations.image_checked_at ELSE NULL END,
      wiki_title = excluded.wiki_title
  `);

  transaction(() => {
    items.forEach((item, index) => {
      const aliases = item.aliases ?? [];

      upsert.run({
        id: item.id,
        name: item.name,
        country_id: item.country,
        lat: item.lat,
        lon: item.lon,
        airport: item.airport ?? null,
        tags: JSON.stringify(item.tags ?? []),
        best_months: JSON.stringify(item.months ?? []),
        budget: item.budget ?? 2,
        blurb: item.blurb ?? "",
        aliases: JSON.stringify(aliases),
        wiki_title: item.wiki ?? item.name,
        popularity: index + 1,
        search_text: normalizeText(item.name, aliases),
      });
    });

    // Drop rows that were removed from the seed file.
    const ids = items.map((item) => item.id);
    db.prepare(
      `DELETE FROM destinations WHERE id NOT IN (${ids.map(() => "?").join(",")})`,
    ).run(...ids);
  });

  log(`destinations seeded: ${items.length}`);
  return items.length;
}

/* =========================================================
   Photos: Wikipedia page summaries -> destinations.image_url
   ========================================================= */

const WIKI_HEADERS = {
  "User-Agent": "Wanderly/1.0 (student travel dashboard)",
  Accept: "application/json",
};

// Wikimedia only serves certain thumbnail widths; 960 is one of them.
function resizeThumbnail(url, width = 960) {
  return url.replace(/\/(\d+)px-([^/]+)$/, `/${width}px-$2`);
}

// Lead images are sometimes a flag, seal or locator map rather than a photo.
const NOT_A_PHOTO =
  /\.svg|map|locator|location|flag|coat_of_arms|seal|logo|emblem|relief|topograph|montage|collage/i;

function isPhoto(url) {
  const file = decodeURIComponent(url.split("?")[0].split("/").pop() ?? "");
  return /\.(jpe?g|webp)$/i.test(file) && !NOT_A_PHOTO.test(file);
}

class RetryLater extends Error {}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function wikiFetch(url) {
  const { ok, status, data } = await fetchJson(url, WIKI_HEADERS);

  if (status === 429 || status >= 500) {
    throw new RetryLater(`Wikipedia returned ${status}`);
  }

  return ok ? data : null;
}

async function withRetries(work, tries = 4) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await work();
    } catch (err) {
      if (attempt >= tries) throw err;
      await wait((err instanceof RetryLater ? 5000 : 1500) * attempt);
    }
  }
}

// One request looks up the lead image and URL of up to 50 articles.
async function fetchLeadImages(titles) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    redirects: "1",
    prop: "pageimages|info",
    inprop: "url",
    piprop: "thumbnail|original",
    pithumbsize: "960",
    pilimit: "50",
    titles: titles.join("|"),
  });

  const data = await wikiFetch(`https://en.wikipedia.org/w/api.php?${params}`);
  const query = data?.query ?? {};

  // Follow "Kraków" -> "Kraków" (normalized) and "Fes" -> "Fez" (redirect).
  const renamed = new Map(
    [...(query.normalized ?? []), ...(query.redirects ?? [])].map((item) => [
      item.from,
      item.to,
    ]),
  );
  const pages = new Map((query.pages ?? []).map((page) => [page.title, page]));

  return new Map(
    titles.map((title) => {
      let resolved = title;
      for (let i = 0; i < 3 && renamed.has(resolved); i += 1) {
        resolved = renamed.get(resolved);
      }

      const page = pages.get(resolved);

      if (!page || page.missing) return [title, null];

      const thumb = page.thumbnail?.source ?? null;
      const original = page.original;

      return [
        title,
        {
          url: page.fullurl ?? null,
          image:
            thumb && isPhoto(thumb)
              ? original?.width && original.width <= 960
                ? original.source
                : thumb
              : null,
        },
      ];
    }),
  );
}

// Fallback when the lead image is a flag or map: the first real photo.
async function fetchFirstPhoto(title) {
  const media = await wikiFetch(
    `https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(title.replace(/ /g, "_"))}`,
  );

  const photo = (media?.items ?? []).find(
    (item) =>
      item.type === "image" && isPhoto(item.title ?? "") && item.srcset?.[0]?.src,
  );

  return photo ? resizeThumbnail(`https:${photo.srcset[0].src}`) : null;
}

let fillingImages = false;

export async function fillDestinationImages() {
  if (fillingImages) return;
  fillingImages = true;

  try {
    const pending = db
      .prepare(
        `SELECT id, wiki_title FROM destinations
         WHERE image_checked_at IS NULL OR image_checked_at < ?
         ORDER BY popularity`,
      )
      .all(Date.now() - IMAGE_RECHECK_MS);

    if (pending.length === 0) return;

    log(`fetching photos for ${pending.length} destinations`);

    const update = db.prepare(
      "UPDATE destinations SET image_url = ?, wiki_url = ?, image_checked_at = ? WHERE id = ?",
    );
    let found = 0;

    for (let i = 0; i < pending.length; i += 50) {
      const batch = pending.slice(i, i + 50);
      let leads;

      try {
        leads = await withRetries(() =>
          fetchLeadImages(batch.map((row) => row.wiki_title)),
        );
      } catch (err) {
        log(`photo lookup failed, will retry next start: ${err.message}`);
        return;
      }

      for (const row of batch) {
        const lead = leads.get(row.wiki_title);
        let image = lead?.image ?? null;

        if (lead && !image) {
          try {
            image = await withRetries(() => fetchFirstPhoto(row.wiki_title));
          } catch {
            continue; // stays unchecked, so the next start tries again
          }
          await wait(500);
        }

        update.run(image, lead?.url ?? null, Date.now(), row.id);
        if (image) found += 1;
      }

      await wait(1000);
    }

    log(`photos done: ${found} of ${pending.length} found`);
  } finally {
    fillingImages = false;
  }
}
