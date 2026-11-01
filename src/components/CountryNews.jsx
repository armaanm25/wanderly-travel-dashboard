import { useEffect, useMemo, useState } from "react";

import { fetchGoogleNews } from "../api/googleNews";
import { fetchTourismNews } from "../api/news";
import ErrorBanner from "./ErrorBanner";
import LoadingState from "./LoadingState";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

const PAGE_SIZE = 6;

const SOURCE_LABELS = {
  reuters: "Reuters",
  google: "Google News",
};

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

function NewsItem({ article }) {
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
        <span className={`news-badge news-badge-${article.source}`}>
          {SOURCE_LABELS[article.source]}
        </span>

        <h3>{article.title}</h3>

        <p className="news-meta">
          {[
            article.source === "google" && article.publisher,
            article.publishedAt && dateFormat.format(article.publishedAt),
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

// Render with key={keyword} so state resets when the country changes.
function CountryNews({ keyword }) {
  const [reutersPage, setReutersPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);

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

    fetchTourismNews(keyword, reutersPage, controller.signal)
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
  }, [keyword, reutersPage, reutersKey]);

  useEffect(() => {
    const controller = new AbortController();

    fetchGoogleNews(keyword, controller.signal)
      .then((articles) => setGoogle({ attempt, articles, error: "" }))
      .catch((err) => {
        if (err.name !== "AbortError") {
          setGoogle({ attempt, articles: [], error: err.message });
        }
      });

    return () => controller.abort();
  }, [keyword, attempt]);

  const articles = useMemo(
    () => mergeArticles(reuters.articles, google.articles),
    [reuters.articles, google.articles],
  );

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
    <section className="country-news" aria-label={`News about ${keyword}`}>
      <h2>Tourism news about {keyword}</h2>
      <p className="news-intro">
        Stories that can affect travel here: safety, transport, weather, health,
        entry rules, events and more.
      </p>

      {articles.length > 0 && (
        <div className="news-list">
          {articles.slice(0, visible).map((article) => (
            <NewsItem key={`${article.source}-${article.id}`} article={article} />
          ))}
        </div>
      )}

      {loading && (
        <LoadingState
          message={`Loading news about ${keyword}...`}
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

      {!loading && failures.length === 0 && articles.length === 0 && (
        <p className="news-empty">No recent tourism-related news found for {keyword}.</p>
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
    </section>
  );
}

export default CountryNews;
