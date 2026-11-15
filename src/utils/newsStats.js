// Small pure helpers for the news section: matching a place, labelling a
// story's topic, and summarising how often news appears.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_COUNT = 8;

// First matching topic wins, so put the most specific ones first.
const TOPICS = [
  { label: "Safety", pattern: /\b(protest|riot|unrest|strike|curfew|terror|attack|shooting|violence|crime|theft|kidnap|evacuat|emergency|security|war |conflict|military|missile)/i },
  { label: "Transport", pattern: /\b(airline|airport|flight|aviation|air traffic|railway|rail |train|ferry|metro |transport|road closure|traffic)/i },
  { label: "Weather", pattern: /\b(weather|storm|hurricane|typhoon|cyclone|flood|earthquake|tsunami|volcano|wildfire|heatwave|heat wave|drought|snow|climate)/i },
  { label: "Health", pattern: /\b(outbreak|virus|epidemic|pandemic|disease|health|quarantine|vaccin)/i },
  { label: "Entry rules", pattern: /\b(visa|passport|border|immigration|customs|embassy|advisory|travel ban)/i },
  { label: "Events", pattern: /\b(festival|concert|exhibition|olympic|world cup|tournament|grand prix|expo |summit|election)/i },
  { label: "Costs", pattern: /\b(currency|exchange rate|inflation|cost of living|tourist tax|fuel price|oil price|energy price|tariff)/i },
];

export function topicOf(article) {
  const text = `${article.title} ${article.summary}`;
  const match = TOPICS.find((topic) => topic.pattern.test(text));

  return match ? match.label : "Travel";
}

// True when the story's title or summary names the place.
export function mentionsPlace(article, place) {
  if (!place) return true;

  return `${article.title} ${article.summary}`
    .toLowerCase()
    .includes(place.toLowerCase());
}

export function timeAgo(date, now) {
  if (!date) return "";

  const days = Math.floor((now - date.getTime()) / DAY_MS);

  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `${months} month${months === 1 ? "" : "s"} ago`;
  }

  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

// Keeps stories from the last `days` days (null keeps everything).
export function withinDays(articles, days, now) {
  if (!days) return articles;

  return articles.filter(
    (article) =>
      article.publishedAt && now - article.publishedAt.getTime() <= days * DAY_MS,
  );
}

function describeFrequency(dated, now) {
  if (dated.length < 2) {
    return dated.length === 1 ? "Only one dated story so far" : "No dated stories";
  }

  const oldest = Math.min(...dated.map((a) => a.publishedAt.getTime()));
  const spanDays = Math.max(7, (now - oldest) / DAY_MS);
  const perWeek = (dated.length / spanDays) * 7;

  if (perWeek >= 1) {
    return `About ${Math.round(perWeek)} ${Math.round(perWeek) === 1 ? "story" : "stories"} a week`;
  }

  const perMonth = (dated.length / spanDays) * 30;
  return `About ${Math.max(1, Math.round(perMonth))} ${Math.round(perMonth) <= 1 ? "story" : "stories"} a month`;
}

export function summarizeNews(articles, now) {
  const dated = articles.filter((article) => article.publishedAt);

  const weeks = Array.from({ length: WEEK_COUNT }, () => 0);
  dated.forEach((article) => {
    const weeksAgo = Math.floor(
      (now - article.publishedAt.getTime()) / (7 * DAY_MS),
    );

    if (weeksAgo >= 0 && weeksAgo < WEEK_COUNT) {
      weeks[WEEK_COUNT - 1 - weeksAgo] += 1;
    }
  });

  const sources = { reuters: 0, google: 0 };
  const topicCounts = new Map();

  articles.forEach((article) => {
    sources[article.source] = (sources[article.source] ?? 0) + 1;

    const topic = topicOf(article);
    topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1);
  });

  return {
    total: articles.length,
    latest: dated.length > 0 ? dated[0].publishedAt : null,
    last7: withinDays(dated, 7, now).length,
    last30: withinDays(dated, 30, now).length,
    frequency: describeFrequency(dated, now),
    weeks,
    sources,
    topics: [...topicCounts.entries()].sort((a, b) => b[1] - a[1]),
  };
}
