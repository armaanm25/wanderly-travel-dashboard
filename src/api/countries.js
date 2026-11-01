import { fetchJson } from "./http";

const BASE_URL = "https://api.restcountries.com/countries/v5";

const API_KEY = import.meta.env.VITE_REST_COUNTRIES_API_KEY;

function createSlug(value = "") {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeCountry(country) {
  const currency = Object.values(country.currencies ?? {})[0];

  const alpha2 = country.codes?.alpha_2?.toLowerCase();
  const alpha3 = country.codes?.alpha_3;

  const name = country.names?.common ?? "Unknown country";

  const rawLanguages = Array.isArray(country.languages)
    ? country.languages
    : Object.values(country.languages ?? {});

  const languages = rawLanguages
    .map((language) => {
      if (typeof language === "string") {
        return language;
      }

      if (!language || typeof language !== "object") {
        return "";
      }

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
        candidates.find((value) => typeof value === "string" && value.trim()) ||
        ""
      );
    })
    .filter(Boolean);

  return {
    id: alpha3 || alpha2 || createSlug(name),
    code: alpha2 || "",
    name,
    officialName: country.names?.official ?? "",
    capital: country.capitals?.[0]?.name ?? "N/A",
    region: country.region ?? "Other",
    subregion: country.subregion ?? "",
    population: country.population ?? 0,
    currency: currency?.name ?? "N/A",
    languages,
    flag: country.flag?.emoji ?? "",
    flagUrl:
      country.flag?.url_svg ||
      country.flag?.url_png ||
      (alpha2 ? `https://flags.restcountries.com/v5/svg/${alpha2}.svg` : ""),

    searchTerms: [
      name,
      country.names?.official,
      country.capitals?.[0]?.name,
      country.region,
      country.subregion,
      currency?.name,
      ...languages,
    ].filter(Boolean),
  };
}

export async function fetchCountries(signal, searchQuery = "") {
  if (!API_KEY) {
    throw new Error("REST Countries API key is missing. Check your .env file.");
  }

  const countries = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const params = new URLSearchParams({
      limit: "100",
      offset: String(offset),
    });

    if (searchQuery) {
      params.set("q", searchQuery);
    }

    const { response, data: result } = await fetchJson(
      `${BASE_URL}?${params}`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
        signal,
      },
    );

    if (!response.ok) {
      const message =
        result?.errors?.[0]?.message ||
        `Country service returned an error (${response.status}).`;

      throw new Error(message);
    }

    const records = result?.data?.objects;

    if (!Array.isArray(records)) {
      throw new Error("The country service returned an unexpected response.");
    }

    countries.push(...records.map(normalizeCountry));

    hasMore = result?.data?.meta?.more === true;
    offset += records.length;

    if (records.length === 0) {
      hasMore = false;
    }
  }

  return countries;
}
