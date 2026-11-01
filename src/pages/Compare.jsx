import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCurrentWeather } from "../api/weather";

const numberFormat = new Intl.NumberFormat("en");

function getWeatherStyle(condition) {
  const normalized = condition?.toLowerCase() || "";

  if (normalized.includes("thunder")) {
    return { emoji: "⛈️", background: "#e9e5f5" };
  }

  if (normalized.includes("drizzle") || normalized.includes("rain")) {
    return { emoji: "🌧️", background: "#dcecf8" };
  }

  if (normalized.includes("snow")) {
    return { emoji: "❄️", background: "#e8f3fa" };
  }

  if (
    normalized.includes("mist") ||
    normalized.includes("fog") ||
    normalized.includes("haze")
  ) {
    return { emoji: "🌫️", background: "#e8edf0" };
  }

  if (normalized.includes("clear")) {
    return { emoji: "☀️", background: "#fff0cf" };
  }

  if (normalized.includes("cloud")) {
    return { emoji: "⛅", background: "#e5edf5" };
  }

  return { emoji: "🌤️", background: "#e8f1f5" };
}

function Compare({ countries }) {
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [weatherById, setWeatherById] = useState({});

  // Keep the selected countries valid when the shortlist changes.
  useEffect(() => {
    const validIds = countries.map((country) => country.id);

    setLeftId((currentId) =>
      validIds.includes(currentId) ? currentId : (validIds[0] ?? ""),
    );

    setRightId((currentId) => {
      if (validIds.includes(currentId) && currentId !== leftId) {
        return currentId;
      }

      return validIds.find((id) => id !== leftId) ?? "";
    });
  }, [countries, leftId]);

  const firstCountry = countries.find((country) => country.id === leftId);
  const secondCountry = countries.find((country) => country.id === rightId);

  // Fetch current weather for both selected capitals.
  useEffect(() => {
    if (!firstCountry || !secondCountry) {
      setWeatherById({});
      return;
    }

    const controller = new AbortController();

    const selectedCountries = [firstCountry, secondCountry];

    setWeatherById(
      Object.fromEntries(
        selectedCountries.map((country) => [
          country.id,
          { loading: true, data: null, error: "" },
        ]),
      ),
    );

    async function loadWeather(country) {
      try {
        const data = await fetchCurrentWeather(
          country.capital,
          country.code.toUpperCase(),
          controller.signal,
        );

        return {
          id: country.id,
          result: { loading: false, data, error: "" },
        };
      } catch (err) {
        if (err.name === "AbortError") {
          return null;
        }

        return {
          id: country.id,
          result: {
            loading: false,
            data: null,
            error: err.message,
          },
        };
      }
    }

    Promise.all(selectedCountries.map(loadWeather)).then((results) => {
      if (controller.signal.aborted) return;

      setWeatherById((current) => {
        const updated = { ...current };

        results.forEach((item) => {
          if (item) {
            updated[item.id] = item.result;
          }
        });

        return updated;
      });
    });

    return () => controller.abort();
  }, [firstCountry, secondCountry]);

  function handleLeftChange(event) {
    const nextId = event.target.value;
    setLeftId(nextId);

    if (nextId === rightId) {
      const alternative = countries.find((country) => country.id !== nextId);
      setRightId(alternative?.id ?? "");
    }
  }

  function handleRightChange(event) {
    const nextId = event.target.value;
    setRightId(nextId);

    if (nextId === leftId) {
      const alternative = countries.find((country) => country.id !== nextId);
      setLeftId(alternative?.id ?? "");
    }
  }

  function swapCountries() {
    setLeftId(rightId);
    setRightId(leftId);
  }

  function renderCountryFacts(country) {
    return (
      <dl className="comparison-facts">
        <div>
          <dt>Capital</dt>
          <dd>{country.capital || "Not available"}</dd>
        </div>
        <div>
          <dt>Region</dt>
          <dd>{country.region || "Not available"}</dd>
        </div>
        <div>
          <dt>Subregion</dt>
          <dd>{country.subregion || "Not available"}</dd>
        </div>
        <div>
          <dt>Population</dt>
          <dd>{numberFormat.format(country.population ?? 0)}</dd>
        </div>
        <div>
          <dt>Currency</dt>
          <dd>{country.currency || "Not available"}</dd>
        </div>
        <div>
          <dt>Languages</dt>
          <dd>
            {country.languages?.length
              ? country.languages.join(", ")
              : "Not available"}
          </dd>
        </div>
      </dl>
    );
  }

  function renderWeather(country) {
    const weather = weatherById[country.id];

    return (
      <section className="comparison-weather">
        <h3>Current Weather</h3>

        <p className="weather-location">
          <span>Weather in</span> {country.capital}
        </p>

        {!weather || weather.loading ? (
          <div className="weather-loading" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <p>Loading current weather...</p>
          </div>
        ) : weather.error || !weather.data ? (
          <div className="weather-error" role="alert">
            <p>Weather is currently unavailable.</p>
            <small>{weather.error || "No weather data received."}</small>
          </div>
        ) : (
          <>
            {(() => {
              const weatherStyle = getWeatherStyle(weather.data.condition);

              return (
                <div className="comparison-weather-main">
                  <div
                    className="comparison-weather-icon"
                    style={{
                      backgroundColor: weatherStyle.background,
                    }}
                  >
                    {weatherStyle.emoji}
                  </div>

                  <div>
                    <strong>{weather.data.temperature}°C</strong>
                    <span>{weather.data.description}</span>
                  </div>
                </div>
              );
            })()}

            <div className="comparison-weather-details">
              <div>
                <span>Feels like</span>
                <strong>{weather.data.feelsLike}°C</strong>
              </div>

              <div>
                <span>Humidity</span>
                <strong>{weather.data.humidity}%</strong>
              </div>

              <div>
                <span>Wind speed</span>
                <strong>{weather.data.windSpeed} m/s</strong>
              </div>
            </div>
          </>
        )}
      </section>
    );
  }

  function renderComparisonCountry(country) {
    return (
      <section className="comparison-country">
        <div className="comparison-country-header">
          {country.flagUrl ? (
            <img
              src={country.flagUrl}
              alt={`Flag of ${country.name}`}
              className="comparison-flag"
            />
          ) : (
            <span className="comparison-flag-placeholder">
              {country.flag || "🌍"}
            </span>
          )}

          <h2>{country.name}</h2>
        </div>

        {renderCountryFacts(country)}
        {renderWeather(country)}

        <Link to={`/country/${country.id}`} className="destination-link">
          View country details
        </Link>
      </section>
    );
  }

  if (countries.length === 0) {
    return (
      <main>
        <h1>Compare Destinations</h1>
        <p>
          Select destinations from your shortlist to compare their country
          information.
        </p>
        <div className="shortlist-empty">
          <h2>No destinations to compare yet</h2>
          <p>
            Add at least two destinations to your shortlist before comparing
            them.
          </p>
          <Link to="/" className="destination-link">
            Explore destinations
          </Link>
        </div>
      </main>
    );
  }

  if (countries.length === 1) {
    return (
      <main>
        <h1>Compare Destinations</h1>
        <p>You need at least two shortlisted destinations to compare them.</p>
        <div className="shortlist-empty">
          <h2>{countries[0].name} is on your shortlist</h2>
          <p>Add one more destination to unlock the comparison.</p>
          <Link to="/" className="destination-link">
            Find another destination
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main>
      <h1>Compare Destinations</h1>
      <p>
        Compare country information and live capital-city weather for your
        shortlisted destinations.
      </p>

      <div className="compare-controls">
        <label>
          First destination
          <select value={leftId} onChange={handleLeftChange}>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="swap-button"
          onClick={swapCountries}
          aria-label="Swap compared destinations"
        >
          ⇄ Swap destinations
        </button>

        <label>
          Second destination
          <select value={rightId} onChange={handleRightChange}>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {firstCountry && secondCountry && (
        <div className="comparison">
          {renderComparisonCountry(firstCountry)}
          {renderComparisonCountry(secondCountry)}
        </div>
      )}
    </main>
  );
}

export default Compare;
