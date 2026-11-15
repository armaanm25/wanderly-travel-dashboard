import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { fetchDestination } from "../api/wanderly";
import CountryNews from "../components/CountryNews";
import DestinationCard, {
  DestinationMedia,
} from "../components/DestinationCard";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingState from "../components/LoadingState";
import { CountryDetailsSkeleton } from "../components/Skeleton";
import TripPlanner from "../components/TripPlanner";
import WeatherCard from "../components/WeatherCard";
import useWeather from "../hooks/useWeather";
import useShortlist from "../hooks/useShortlist";
import {
  BUDGETS,
  STYLE_LABELS,
  formatLocalTime,
  formatMonths,
  formatTimeDifference,
  isInSeason,
} from "../utils/destination";

function DestinationDetails() {
  const { id } = useParams();
  const { shortlistIds, toggleShortlist } = useShortlist();

  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: "", data: null, error: "" });
  const requestKey = `${id}#${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();

    fetchDestination(id, controller.signal)
      .then((data) => setResult({ key: requestKey, data, error: "" }))
      .catch((err) => {
        if (err.name !== "AbortError") {
          setResult({
            key: requestKey,
            data: null,
            error: err.status === 404 ? "not-found" : err.message,
          });
        }
      });

    return () => controller.abort();
  }, [id, requestKey]);

  const loading = result.key !== requestKey;
  const destination = loading ? null : result.data?.destination;
  const related = loading ? [] : (result.data?.related ?? []);

  const weather = useWeather(
    destination ? { destination: destination.id } : null,
  );

  if (loading) {
    return (
      <main>
        <LoadingState message="Loading destination..." variant="inline">
          <CountryDetailsSkeleton />
        </LoadingState>
      </main>
    );
  }

  if (result.error === "not-found" || (!result.error && !destination)) {
    return (
      <main>
        <EmptyState
          variant="location"
          title="Destination not found"
          message="We couldn't find that destination. The link may be out of date."
        >
          <Link to="/" className="destination-link">
            Explore destinations
          </Link>
        </EmptyState>
      </main>
    );
  }

  if (result.error) {
    return (
      <main>
        <ErrorBanner
          title="Unable to load this destination"
          message={result.error}
          onRetry={() => setRetryCount((count) => count + 1)}
        />
        <Link to="/" className="destination-link back-link">
          Back to Explore
        </Link>
      </main>
    );
  }

  const { country } = destination;
  const budget = BUDGETS[destination.budget];
  const isShortlisted = shortlistIds.includes(destination.id);
  const inSeason = isInSeason(destination);
  const offset = weather.data?.timezoneOffset;

  const facts = [
    {
      label: "Best time to visit",
      value: `${formatMonths(destination.bestMonths)}${inSeason ? " (in season now)" : ""}`,
    },
    {
      label: "Budget",
      value: budget ? `${budget.symbol} ${budget.label}` : "Not rated",
    },
    {
      label: "Local time",
      value:
        typeof offset === "number"
          ? `${formatLocalTime(offset)} (${formatTimeDifference(offset)})`
          : weather.loading
            ? "Loading..."
            : "Not available",
    },
    { label: "Currency", value: country.currency || "Not available" },
    {
      label: "Languages",
      value: country.languages?.length
        ? country.languages.join(", ")
        : "Not available",
    },
    {
      label: "Nearest major airport",
      value: destination.airport || "Not available",
    },
  ];

  return (
    <main>
      <header className="place-hero" data-region={country.region}>
        <div className="place-hero-media">
          <DestinationMedia destination={destination} />
        </div>

        <div className="place-hero-text">
          <span className="detail-region">{country.region}</span>
          <h1 className="detail-title">{destination.name}</h1>

          {country.name && (
            <Link to={`/country/${country.id}`} className="place-country-link">
              {country.flagUrl && (
                <img
                  className="destination-country-flag"
                  src={country.flagUrl}
                  alt=""
                />
              )}
              {country.name}
            </Link>
          )}

          {destination.blurb && (
            <p className="detail-intro">{destination.blurb}</p>
          )}

          {destination.tags?.length > 0 && (
            <ul className="tag-list" aria-label="Travel styles">
              {destination.tags.map((tag) => (
                <li key={tag} className="tag">
                  {STYLE_LABELS[tag] ?? tag}
                </li>
              ))}
            </ul>
          )}

          <div className="place-hero-actions">
            <button
              type="button"
              className={`button ${isShortlisted ? "is-saved" : ""}`}
              onClick={() => toggleShortlist(destination)}
              aria-pressed={isShortlisted}
            >
              {isShortlisted ? "Saved to shortlist" : "Save to shortlist"}
            </button>

            {destination.wikiUrl && (
              <a
                className="photo-credit"
                href={destination.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Photo and info from Wikipedia ↗
              </a>
            )}
          </div>
        </div>
      </header>

      <section aria-label={`Current weather in ${destination.name}`}>
        {weather.loading && (
          <LoadingState
            message={`Loading weather for ${destination.name}...`}
            variant="compact"
          />
        )}

        {weather.data && (
          <WeatherCard
            temperature={weather.data.temperature}
            weather={weather.data.description}
            capital={destination.name}
            sourceStatus={weather.data.sourceStatus}
            sourceCount={weather.data.sourceCount}
          />
        )}

        {weather.error && (
          <ErrorBanner
            compact
            title="Weather unavailable"
            message={weather.error}
            onRetry={weather.retry}
            retryLabel="Retry weather"
          />
        )}
      </section>

      <dl className="detail-facts">
        {facts.map((fact) => (
          <div key={fact.label} className="detail-fact">
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      <TripPlanner
        key={`trip-${destination.id}`}
        place={{
          city: destination.name,
          countryName: country.name,
          airport: destination.airport,
        }}
      />

      {related.length > 0 && (
        <section className="related-section" aria-labelledby="related-heading">
          <div className="section-heading">
            <h2 id="related-heading">More in {country.name}</h2>
            <Link to={`/country/${country.id}`} className="text-link">
              About {country.name}
            </Link>
          </div>

          <div className="country-grid">
            {related.slice(0, 3).map((item) => (
              <DestinationCard
                key={item.id}
                destination={item}
                isShortlisted={shortlistIds.includes(item.id)}
                onToggleShortlist={toggleShortlist}
              />
            ))}
          </div>
        </section>
      )}

      <CountryNews
        key={destination.id}
        place={{ city: destination.name, country: country.name }}
      />
    </main>
  );
}

export default DestinationDetails;
