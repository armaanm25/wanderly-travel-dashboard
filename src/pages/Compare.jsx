import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCurrentWeather } from "../api/weather";
import WeatherIcon from "../components/WeatherIcon";
import LoadingState from "../components/LoadingState";
import { getSourceNote } from "../utils/weatherSource";
import EmptyState from "../components/EmptyState";

const numberFormat = new Intl.NumberFormat("en");

function getWeatherStyle(condition) {
  const normalized = condition?.toLowerCase() || "";

  if (normalized.includes("thunder")) {
    return { icon: "thunderstorm", tone: "thunderstorm" };
  }

  if (normalized.includes("drizzle") || normalized.includes("rain")) {
    return { icon: "rain", tone: "rain" };
  }

  if (normalized.includes("snow")) {
    return { icon: "snow", tone: "snow" };
  }

  if (
    normalized.includes("mist") ||
    normalized.includes("fog") ||
    normalized.includes("haze")
  ) {
    return { icon: "mist", tone: "mist" };
  }

  if (normalized.includes("clear")) {
    return { icon: "clear", tone: "clear" };
  }

  if (normalized.includes("cloud")) {
    return { icon: "clouds", tone: "clouds" };
  }

  return { icon: "partly", tone: "default" };
}

function Compare({ countries }) {
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [weatherById, setWeatherById] = useState({});

  const validIds = countries.map((country) => country.id);

  const activeLeftId = validIds.includes(leftId) ? leftId : (validIds[0] ?? "");

  const activeRightId =
    validIds.includes(rightId) && rightId !== activeLeftId
      ? rightId
      : (validIds.find((id) => id !== activeLeftId) ?? "");

  const firstCountry = countries.find((country) => country.id === activeLeftId);
  const secondCountry = countries.find(
    (country) => country.id === activeRightId,
  );

  useEffect(() => {
    if (!firstCountry || !secondCountry) return undefined;

    const controller = new AbortController();

    const selectedCountries = [firstCountry, secondCountry];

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

    if (nextId === activeRightId) {
      setRightId(activeLeftId);
    } else {
      setRightId(activeRightId);
    }
  }

  function handleRightChange(event) {
    const nextId = event.target.value;
    setRightId(nextId);

    if (nextId === activeLeftId) {
      setLeftId(activeRightId);
    } else {
      setLeftId(activeLeftId);
    }
  }

  function swapCountries() {
    setLeftId(activeRightId);
    setRightId(activeLeftId);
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
          <LoadingState message="Loading current weather..." variant="compact" />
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
                    className={`comparison-weather-icon weather-tone-${weatherStyle.tone}`}
                  >
                    <WeatherIcon name={weatherStyle.icon} size={26} />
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

            <small className="weather-source-note">
              {getSourceNote(
                weather.data.sourceStatus,
                weather.data.sourceCount,
              )}
            </small>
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
              onError={(e) => {
                e.currentTarget.style.display = "none";
                e.currentTarget.nextElementSibling.style.display = "grid";
              }}
            />
          ) : null}

          <span
            className="comparison-flag-placeholder"
            style={{ display: country.flagUrl ? "none" : "grid" }}
            role="img"
            aria-label={`Flag unavailable for ${country.name}`}
          >
            {country.flag || <WeatherIcon name="globe" size={22} />}
          </span>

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
        <EmptyState
          variant="saved"
          title="No destinations to compare yet"
          message="Add at least two destinations to your shortlist before comparing them."
        >
          <Link to="/" className="destination-link">
            Explore destinations
          </Link>
        </EmptyState>
      </main>
    );
  }

  if (countries.length === 1) {
    return (
      <main>
        <h1>Compare Destinations</h1>
        <p>You need at least two shortlisted destinations to compare them.</p>
        <EmptyState
          variant="saved"
          title={`${countries[0].name} is on your shortlist`}
          message="Add one more destination to unlock the comparison."
        >
          <Link to="/" className="destination-link">
            Find another destination
          </Link>
        </EmptyState>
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
          <select value={activeLeftId} onChange={handleLeftChange}>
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
          <select value={activeRightId} onChange={handleRightChange}>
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
