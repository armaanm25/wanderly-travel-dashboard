import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { fetchCountries } from "../api/countries";
import { fetchCurrentWeather } from "../api/weather";

import WeatherCard from "../components/WeatherCard";

function CountryDetails() {
  const { name } = useParams();

  const [country, setCountry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState("");
  const [weatherRetry, setWeatherRetry] = useState(0);

  // Retrieve the selected country from the live REST Countries data.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCountry() {
      setLoading(true);
      setError("");
      setCountry(null);
      setWeather(null);
      setWeatherError("");

      try {
        const countries = await fetchCountries(controller.signal);

        const selectedCountry = countries.find(
          (item) => item.id.toLowerCase() === name.toLowerCase()
        );

        if (!selectedCountry) {
          throw new Error("We couldn't find that destination.");
        }

        setCountry(selectedCountry);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCountry();

    return () => controller.abort();
  }, [name]);

  // Retrieve current weather using the shared weather service.
  useEffect(() => {
    if (!country) return;

    const controller = new AbortController();

    async function loadWeather() {
      setWeatherLoading(true);
      setWeatherError("");
      setWeather(null);

      if (country.capital === "N/A" || !country.code) {
        setWeatherError(
          "Weather is unavailable for this destination."
        );
        setWeatherLoading(false);
        return;
      }

      try {
        const result = await fetchCurrentWeather(
          country.capital,
          country.code.toUpperCase(),
          controller.signal
        );

        setWeather(result);
      } catch (err) {
        if (err.name !== "AbortError") {
          setWeatherError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setWeatherLoading(false);
        }
      }
    }

    loadWeather();

    return () => controller.abort();
  }, [country, weatherRetry]);

  if (loading) {
    return (
      <main>
        <div className="loading-panel" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <p>Loading country details...</p>
        </div>
      </main>
    );
  }

  if (error || !country) {
    return (
      <main>
        <div className="error-state" role="alert">
          <h1>Country not found</h1>
          <p>{error || "We couldn't find that destination."}</p>
        </div>
      </main>
    );
  }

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
            {country.flag || "🌍"}
          </span>
        )}
      </header>

      <section aria-label="Current capital weather">
        {weatherLoading && (
          <p className="loading-state" role="status">
            Loading weather for {country.capital}...
          </p>
        )}

        {!weatherLoading && weather && (
          <WeatherCard
            temperature={weather.temperature}
            weather={weather.description}
            capital={country.capital}
          />
        )}

        {!weatherLoading && weatherError && (
          <div className="error-state" role="alert">
            <h2>Weather unavailable</h2>
            <p>{weatherError}</p>

            <button
              type="button"
              className="button"
              onClick={() => setWeatherRetry((count) => count + 1)}
            >
              Retry weather
            </button>
          </div>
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
    </main>
  );
}

export default CountryDetails;
