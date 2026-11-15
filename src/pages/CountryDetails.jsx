import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { fetchCountry } from "../api/wanderly";
import CountryNews from "../components/CountryNews";
import DestinationCard from "../components/DestinationCard";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import LoadingState from "../components/LoadingState";
import { CountryDetailsSkeleton } from "../components/Skeleton";
import TripPlanner from "../components/TripPlanner";
import WeatherCard from "../components/WeatherCard";
import WeatherIcon from "../components/WeatherIcon";
import useWeather from "../hooks/useWeather";
import useShortlist from "../hooks/useShortlist";

function CountryDetails() {
  const { id } = useParams();
  const { shortlistIds, toggleShortlist } = useShortlist();

  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: "", data: null, error: "" });
  const requestKey = `${id}#${retryCount}`;

  useEffect(() => {
    const controller = new AbortController();

    fetchCountry(id, controller.signal)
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
  const country = loading ? null : result.data?.country;
  const destinations = loading ? [] : (result.data?.destinations ?? []);

  const weather = useWeather(country?.capital ? { country: country.id } : null);

  if (loading) {
    return (
      <main>
        <LoadingState message="Loading country details..." variant="inline">
          <CountryDetailsSkeleton />
        </LoadingState>
      </main>
    );
  }

  if (result.error === "not-found" || (!result.error && !country)) {
    return (
      <main>
        <EmptyState
          variant="location"
          title="Country not found"
          message="We couldn't find that country. The link may be out of date."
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
          title="Unable to load country details"
          message={result.error}
          onRetry={() => setRetryCount((count) => count + 1)}
        />
        <Link to="/" className="destination-link back-link">
          Back to Explore
        </Link>
      </main>
    );
  }

  const facts = [
    { label: "Capital", value: country.capital || "Not available" },
    { label: "Population", value: country.population.toLocaleString() },
    { label: "Currency", value: country.currency || "Not available" },
    {
      label: "Languages",
      value: country.languages?.length
        ? country.languages.join(", ")
        : "Not available",
    },
  ];

  return (
    <main>
      <header className="detail-header" data-region={country.region}>
        <div>
          <span className="detail-region">
            {[country.region, country.subregion].filter(Boolean).join(" · ")}
          </span>
          <h1 className="detail-title">{country.name}</h1>
          <p className="detail-intro">
            {destinations.length > 0
              ? `${destinations.length} featured destination${destinations.length === 1 ? "" : "s"}, plus country facts and weather in ${country.capital || "the capital"}.`
              : "Country facts and current weather in the capital."}
          </p>
        </div>

        {country.flagUrl ? (
          <img
            className="detail-flag"
            src={country.flagUrl}
            alt={`Flag of ${country.name}`}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <span className="detail-flag" role="img">
            {country.flag || <WeatherIcon name="globe" size={40} />}
          </span>
        )}
      </header>

      {destinations.length > 0 && (
        <section className="related-section" aria-labelledby="where-heading">
          <div className="section-heading">
            <h2 id="where-heading">Where to go in {country.name}</h2>
          </div>

          <div className="country-grid">
            {destinations.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
                isShortlisted={shortlistIds.includes(destination.id)}
                onToggleShortlist={toggleShortlist}
              />
            ))}
          </div>
        </section>
      )}

      {country.capital && (
        <section aria-label={`Current weather in ${country.capital}`}>
          {weather.loading && (
            <LoadingState
              message={`Loading weather for ${country.capital}...`}
              variant="compact"
            />
          )}

          {weather.data && (
            <WeatherCard
              temperature={weather.data.temperature}
              weather={weather.data.description}
              capital={country.capital}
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
      )}

      <dl className="detail-facts">
        {facts.map((fact) => (
          <div key={fact.label} className="detail-fact">
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>

      {destinations.length === 0 && country.capital && (
        <TripPlanner
          key={`trip-${country.id}`}
          place={{ city: country.capital, countryName: country.name }}
        />
      )}

      <CountryNews key={country.id} place={{ country: country.name }} />
    </main>
  );
}

export default CountryDetails;
