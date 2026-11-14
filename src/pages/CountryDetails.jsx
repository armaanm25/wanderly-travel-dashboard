import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { fetchCurrentWeather } from "../api/weather";

import CountryNews from "../components/CountryNews";
import TripPlanner from "../components/TripPlanner";
import WeatherCard from "../components/WeatherCard";
import WeatherIcon from "../components/WeatherIcon";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";
import { CountryDetailsSkeleton } from "../components/Skeleton";

function CountryDetails({ countries = [], loading, error, onRetry }) {
  const { name } = useParams();

  const [weatherRetry, setWeatherRetry] = useState(0);
  const [weatherResult, setWeatherResult] = useState({
    key: "",
    data: null,
    error: "",
  });

  const country = useMemo(
    () =>
      countries.find(
        (item) => item.id.toLowerCase() === name.toLowerCase()
      ) ?? null,
    [countries, name]
  );

  const weatherUnavailable =
    Boolean(country) && (country.capital === "N/A" || !country.code);

  const weatherKey = country ? `${country.id}:${weatherRetry}` : "";

  useEffect(() => {
    if (!country || weatherUnavailable) return undefined;

    const controller = new AbortController();
    const requestKey = `${country.id}:${weatherRetry}`;

    fetchCurrentWeather(
      country.capital,
      country.code.toUpperCase(),
      controller.signal
    )
      .then((data) => {
        setWeatherResult({ key: requestKey, data, error: "" });
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setWeatherResult({ key: requestKey, data: null, error: err.message });
        }
      });

    return () => controller.abort();
  }, [country, weatherRetry, weatherUnavailable]);

  if (loading) {
    return (
      <main>
        <LoadingState message="Loading country details..." variant="inline">
          <CountryDetailsSkeleton />
        </LoadingState>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <ErrorBanner
          title="Unable to load country details"
          message={error}
          onRetry={onRetry}
        />

        <Link to="/" className="destination-link back-link">
          Back to Explore
        </Link>
      </main>
    );
  }

  if (!country) {
    return (
      <main>
        <EmptyState
          variant="location"
          title="Country not found"
          message="We couldn't find that destination. It may have been renamed or the link may be incorrect."
        >
          <Link to="/" className="destination-link">
            Explore destinations
          </Link>
        </EmptyState>
      </main>
    );
  }

  const weatherLoading =
    !weatherUnavailable && weatherResult.key !== weatherKey;

  const weather = weatherLoading ? null : weatherResult.data;

  const weatherError = weatherUnavailable
    ? "Weather is unavailable for this destination."
    : weatherLoading
      ? ""
      : weatherResult.error;

  const facts = [
    {
      label: "Capital",
      value: country.capital,
    },
    {
      label: "Population",
      value: country.population.toLocaleString(),
    },
    {
      label: "Currency",
      value: country.currency,
    },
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
          <span className="detail-region">{country.region}</span>
          <h1 className="detail-title">{country.name}</h1>
          <p className="detail-intro">
            Explore information and current weather for this destination.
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

      <section aria-label="Current capital weather">
        {weatherLoading && (
          <LoadingState
            message={`Loading weather for ${country.capital}...`}
            variant="compact"
          />
        )}

        {!weatherLoading && weather && (
          <WeatherCard
            temperature={weather.temperature}
            weather={weather.description}
            capital={country.capital}
            sourceStatus={weather.sourceStatus}
            sourceCount={weather.sourceCount}
          />
        )}

        {!weatherLoading && weatherError && (
          <ErrorBanner
            compact
            title="Weather unavailable"
            message={weatherError}
            onRetry={
              weatherUnavailable
                ? undefined
                : () => setWeatherRetry((count) => count + 1)
            }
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

      <TripPlanner key={`trip-${country.id}`} country={country} />

      <CountryNews key={country.id} keyword={country.name} />
    </main>
  );
}

export default CountryDetails;
