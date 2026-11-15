import { useEffect, useMemo, useState } from "react";

import { fetchGoogleNews } from "../api/googleNews";
import { fetchTourismNews } from "../api/news";
import ErrorBanner from "./ErrorBanner";
import LoadingState from "./LoadingState";
import {
  mentionsPlace,
  summarizeNews,
  timeAgo,
  topicOf,
  withinDays,
} from "../utils/newsStats";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const PAGE_SIZE = 6;

const SOURCE_LABELS = {
  reuters: "Reuters",
  google: "Google News",
};

const RANGES = [
  { id: "all", label: "Any time", days: null },
  { id: "30", label: "Past 30 days", days: 30 },
  { id: "7", label: "Past 7 days", days: 7 },
];

function normalizeTitle(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Newest first, dropping a Google story that Reuters already has.
function mergeArticles(reutersArticles, googleArticles) {
  const seen = new Set(reutersArticles.map((a) => normalizeTitle(a.title)));

  const uniqueGoogle = googleArticles.filter((article) => {
    const key = normalizeTitle(article.title);

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });

  return [...reutersArticles, ...uniqueGoogle].sort(
    (a, b) => (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
  );
}

function ArticleBody({ blocks }) {
  return (
    <div className="news-body">
      {blocks.map((block, index) => {
        if (block.type === "header") {
          return <h4 key={index}>{block.text}</h4>;
        }

        if (block.type === "list") {
          return (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          );
        }

        return <p key={index}>{block.text}</p>;
      })}
    </div>
  );
}

function NewsItem({ article, now }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = article.blocks.length > 0;

  return (
    <article className="news-item">
      {article.image && (
        <img
          className="news-image"
          src={article.image}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}

      <div className="news-content">
        <div className="news-badges">
          <span className={`news-badge news-badge-${article.source}`}>
            {SOURCE_LABELS[article.source]}
          </span>

          <span className="news-topic">{topicOf(article)}</span>
        </div>

        <h3>{article.title}</h3>

        <p className="news-meta">
          {[
            article.source === "google" && article.publisher,
            article.publishedAt &&
              `${dateFormat.format(article.publishedAt)} (${timeAgo(article.publishedAt, now)})`,
            article.minutesToRead && `${article.minutesToRead} min read`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {expanded ? (
          <ArticleBody blocks={article.blocks} />
        ) : (
          <p className="news-summary">{article.summary}</p>
        )}

        <div className="news-actions">
          {canExpand && (
            <button
              type="button"
              className="news-toggle"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
            >
              {expanded ? "Show less" : "Read full article"}
            </button>
          )}

          {article.url && (
            <a
              className="news-source-link"
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {canExpand ? "View on Reuters ↗" : "Read full article ↗"}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

// How often news appears: counts, the newest story, a weekly bar chart and
// the mix of sources and topics.
function NewsStats({ stats, now }) {
  const tallest = Math.max(1, ...stats.weeks);

  return (
    <div className="news-stats" aria-label="News activity">
      <dl className="news-stat-grid">
        <div>
          <dt>Stories</dt>
          <dd>{stats.total}</dd>
        </div>
        <div>
          <dt>Latest</dt>
          <dd>{stats.latest ? timeAgo(stats.latest, now) : "None dated"}</dd>
        </div>
        <div>
          <dt>Last 7 days</dt>
          <dd>{stats.last7}</dd>
        </div>
        <div>
          <dt>Last 30 days</dt>
          <dd>{stats.last30}</dd>
        </div>
      </dl>

      <p className="news-frequency">{stats.frequency}</p>

      <div
        className="news-weeks"
        role="img"
        aria-label={`Stories per week for the last ${stats.weeks.length} weeks: ${stats.weeks.join(", ")}`}
      >
        {stats.weeks.map((count, index) => (
          <div key={index} className="news-week">
            <span
              className="news-week-bar"
              style={{ height: `${Math.max(4, (count / tallest) * 100)}%` }}
            />
            <small>{count}</small>
          </div>
        ))}
      </div>
      <p className="news-weeks-caption">Stories per week, oldest to newest</p>

      <ul className="news-topics" aria-label="Topics">
        {stats.topics.map(([label, count]) => (
          <li key={label} className="news-topic">
            {label} {count}
          </li>
        ))}
      </ul>

      <p className="news-sources">
        Reuters {stats.sources.reuters} · Google News {stats.sources.google}
      </p>
    </div>
  );
}

// Render with key={scope} so state resets when City / Country changes.
function NewsFeed({ keyword, qualifier, mustMention, label, onShowCountry }) {
  const [reutersPage, setReutersPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [range, setRange] = useState("all");
  // Read the clock once, so every "x days ago" on screen agrees.
  const [now] = useState(() => Date.now());

  const [reuters, setReuters] = useState({
    requestKey: "",
    articles: [],
    lastPage: 0,
    totalPages: 0,
    error: "",
  });
  const [google, setGoogle] = useState({
    attempt: -1,
    articles: [],
    error: "",
  });

  const reutersKey = `${reutersPage}:${attempt}`;
  const reutersLoading = reuters.requestKey !== reutersKey;
  const googleLoading = google.attempt !== attempt;
  const loading = reutersLoading || googleLoading;

  useEffect(() => {
    const controller = new AbortController();
    const keep = (article) => mentionsPlace(article, mustMention);

    fetchTourismNews(keyword, reutersPage, controller.signal, keep)
      .then((data) => {
        setReuters((prev) => {
          const known = new Set(prev.articles.map((item) => item.id));
          const fresh = data.articles.filter((item) => !known.has(item.id));

          return {
            requestKey: reutersKey,
            articles: [...prev.articles, ...fresh],
            lastPage: data.lastPage,
            totalPages: data.totalPages,
            error: "",
          };
        });
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setReuters((prev) => ({
            ...prev,
            requestKey: reutersKey,
            error: err.message,
          }));
        }
      });

    return () => controller.abort();
  }, [keyword, mustMention, reutersPage, reutersKey]);

  useEffect(() => {
    const controller = new AbortController();

    fetchGoogleNews(keyword, controller.signal, qualifier)
      .then((articles) =>
        setGoogle({
          attempt,
          articles: articles.filter((item) => mentionsPlace(item, mustMention)),
          error: "",
        }),
      )
      .catch((err) => {
        if (err.name !== "AbortError") {
          setGoogle({ attempt, articles: [], error: err.message });
        }
      });

    return () => controller.abort();
  }, [keyword, qualifier, mustMention, attempt]);

  const merged = useMemo(
    () => mergeArticles(reuters.articles, google.articles),
    [reuters.articles, google.articles],
  );

  const days = RANGES.find((item) => item.id === range)?.days ?? null;
  const articles = withinDays(merged, days, now);
  const stats = summarizeNews(merged, now);

  const hasMoreReuters = reuters.lastPage < reuters.totalPages;
  const hasMore = visible < articles.length || hasMoreReuters;

  const failures = [
    !reutersLoading && reuters.error && `Reuters: ${reuters.error}`,
    !googleLoading && google.error && `Google News: ${google.error}`,
  ].filter(Boolean);

  const allFailed = !loading && failures.length === 2;

  function handleLoadMore() {
    setVisible((count) => count + PAGE_SIZE);

    if (hasMoreReuters && !reutersLoading) {
      setReutersPage(reuters.lastPage + 1);
    }
  }

  return (
    <>
      {merged.length > 0 && <NewsStats stats={stats} now={now} />}

      {merged.length > 0 && (
        <label className="news-range">
          <span>Show</span>
          <select value={range} onChange={(e) => setRange(e.target.value)}>
            {RANGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      )}

      {articles.length > 0 && (
        <div className="news-list">
          {articles.slice(0, visible).map((article) => (
            <NewsItem
              key={`${article.source}-${article.id}`}
              article={article}
              now={now}
            />
          ))}
        </div>
      )}

      {loading && (
        <LoadingState
          message={`Loading news about ${label}...`}
          variant="compact"
        />
      )}

      {!loading && failures.length > 0 && (
        <ErrorBanner
          compact
          title={allFailed ? "News unavailable" : "Some news sources unavailable"}
          message={failures.join(" ")}
          onRetry={() => setAttempt((count) => count + 1)}
          retryLabel="Retry news"
        />
      )}

      {!loading && failures.length === 0 && merged.length === 0 && (
        <div className="news-empty">
          <p>No recent tourism-related news found for {label}.</p>

          {onShowCountry && (
            <button
              type="button"
              className="destination-link"
              onClick={onShowCountry}
            >
              Show news for the whole country
            </button>
          )}
        </div>
      )}

      {!loading && merged.length > 0 && articles.length === 0 && (
        <p className="news-empty">
          No stories in this time range. Try a wider range.
        </p>
      )}

      {!loading && hasMore && articles.length > 0 && (
        <button
          type="button"
          className="destination-link news-more"
          onClick={handleLoadMore}
        >
          Load more news
        </button>
      )}
    </>
  );
}

// `place` is { city, country }. With a city, readers can switch between news
// about the city and news about the whole country.
// Render with a key so it resets when the place changes.
function CountryNews({ place }) {
  const { city, country } = place;
  const [scope, setScope] = useState(city ? "city" : "country");

  const isCity = scope === "city" && Boolean(city);
  const label = isCity ? city : country;

  return (
    <section className="country-news" aria-label={`News about ${label}`}>
      <h2>Tourism news about {label}</h2>
      <p className="news-intro">
        Stories that can affect travel here: safety, transport, weather, health,
        entry rules, events and more.
      </p>

      {city && (
        <div className="news-tabs" role="group" aria-label="News area">
          <button
            type="button"
            className={`news-tab ${isCity ? "is-active" : ""}`}
            aria-pressed={isCity}
            onClick={() => setScope("city")}
          >
            {city} only
          </button>
          <button
            type="button"
            className={`news-tab ${!isCity ? "is-active" : ""}`}
            aria-pressed={!isCity}
            onClick={() => setScope("country")}
          >
            All of {country}
          </button>
        </div>
      )}

      <NewsFeed
        key={isCity ? `city:${city}` : `country:${country}`}
        keyword={isCity ? city : country}
        qualifier={isCity ? country : ""}
        mustMention={isCity ? city : ""}
        label={label}
        onShowCountry={isCity ? () => setScope("country") : undefined}
      />
    </section>
  );
}

export default CountryNews;
