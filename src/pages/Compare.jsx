import { useState } from "react";
import { Link } from "react-router-dom";

import { DestinationMedia } from "../components/DestinationCard";
import EmptyState from "../components/EmptyState";
import LoadingState from "../components/LoadingState";
import WeatherIcon from "../components/WeatherIcon";
import useWeather from "../hooks/useWeather";
import useShortlist from "../hooks/useShortlist";

import {
  BUDGETS,
  STYLE_LABELS,
  formatLocalTime,
  formatMonths,
  isInSeason,
} from "../utils/destination";
import { getSourceNote } from "../utils/weatherSource";

function getWeatherStyle(condition) {
  const normalized = condition?.toLowerCase() || "";

  if (normalized.includes("thunder"))
    return { icon: "thunderstorm", tone: "thunderstorm" };
  if (normalized.includes("drizzle") || normalized.includes("rain"))
    return { icon: "rain", tone: "rain" };
  if (normalized.includes("snow")) return { icon: "snow", tone: "snow" };
  if (
    normalized.includes("mist") ||
    normalized.includes("fog") ||
    normalized.includes("haze")
  ) {
    return { icon: "mist", tone: "mist" };
  }
  if (normalized.includes("clear")) return { icon: "clear", tone: "clear" };
  if (normalized.includes("cloud")) return { icon: "clouds", tone: "clouds" };

  return { icon: "partly", tone: "default" };
}

function ComparisonWeather({ destination, weather }) {
  return (
    <section className="comparison-weather">
      <h3>Weather right now</h3>

      {weather.loading ? (
        <LoadingState message="Loading current weather..." variant="compact" />
      ) : weather.error || !weather.data ? (
        <div className="weather-error" role="alert">
          <p>Weather is currently unavailable.</p>
          <small>{weather.error || "No weather data received."}</small>
        </div>
      ) : (
        <>
          {(() => {
            const style = getWeatherStyle(weather.data.condition);

            return (
              <div className="comparison-weather-main">
                <div
                  className={`comparison-weather-icon weather-tone-${style.tone}`}
                >
                  <WeatherIcon name={style.icon} size={26} />
                </div>

                <div>
                  <strong>{weather.data.temperature}°C</strong>
                  <span>
                    {weather.data.description} in {destination.name}
                  </span>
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
              <span>Local time</span>
              <strong>
                {formatLocalTime(weather.data.timezoneOffset) || "N/A"}
              </strong>
            </div>
          </div>

          <small className="weather-source-note">
            {getSourceNote(weather.data.sourceStatus, weather.data.sourceCount)}
          </small>
        </>
      )}
    </section>
  );
}

function ComparisonColumn({ destination, weather }) {
  const { country } = destination;
  const budget = BUDGETS[destination.budget];
  const inSeason = isInSeason(destination);

  const facts = [
    ["Country", country?.name],
    ["Region", country?.region],
    [
      "Best time",
      `${formatMonths(destination.bestMonths)}${inSeason ? " (in season now)" : ""}`,
    ],
    ["Budget", budget ? `${budget.symbol} ${budget.label}` : null],
    [
      "Good for",
      destination.tags?.map((tag) => STYLE_LABELS[tag] ?? tag).join(", "),
    ],
    ["Currency", country?.currency],
    ["Languages", country?.languages?.join(", ")],
    ["Nearest airport", destination.airport],
  ];

  return (
    <section className="comparison-country">
      <div className="comparison-media">
        <DestinationMedia destination={destination} />
      </div>

      <div className="comparison-country-header">
        <h2>{destination.name}</h2>
      </div>

      <dl className="comparison-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "Not available"}</dd>
          </div>
        ))}
      </dl>

      <ComparisonWeather destination={destination} weather={weather} />

      <Link to={`/destination/${destination.id}`} className="destination-link">
        View destination
      </Link>
    </section>
  );
}

function Compare() {
  const { shortlist: destinations } = useShortlist();

  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  const validIds = destinations.map((item) => item.id);
  const activeLeftId = validIds.includes(leftId) ? leftId : (validIds[0] ?? "");
  const activeRightId =
    validIds.includes(rightId) && rightId !== activeLeftId
      ? rightId
      : (validIds.find((id) => id !== activeLeftId) ?? "");

  const first = destinations.find((item) => item.id === activeLeftId);
  const second = destinations.find((item) => item.id === activeRightId);

  const firstWeather = useWeather(first ? { destination: first.id } : null);
  const secondWeather = useWeather(second ? { destination: second.id } : null);

  function handleLeftChange(event) {
    const nextId = event.target.value;
    setLeftId(nextId);
    setRightId(nextId === activeRightId ? activeLeftId : activeRightId);
  }

  function handleRightChange(event) {
    const nextId = event.target.value;
    setRightId(nextId);
    setLeftId(nextId === activeLeftId ? activeRightId : activeLeftId);
  }

  function swap() {
    setLeftId(activeRightId);
    setRightId(activeLeftId);
  }

  if (destinations.length < 2) {
    return (
      <main>
        <h1>Compare destinations</h1>
        <p>Put two shortlisted places side by side.</p>

        <EmptyState
          variant="saved"
          title={
            destinations.length === 1
              ? `${destinations[0].name} is on your shortlist`
              : "No destinations to compare yet"
          }
          message={
            destinations.length === 1
              ? "Save one more destination to unlock the comparison."
              : "Save at least two destinations to your shortlist first."
          }
        >
          <Link to="/" className="destination-link">
            {destinations.length === 1
              ? "Find another destination"
              : "Explore destinations"}
          </Link>
        </EmptyState>
      </main>
    );
  }

  return (
    <main>
      <h1>Compare destinations</h1>
      <p>Season, budget and live weather for two places on your shortlist.</p>

      <div className="compare-controls">
        <label>
          First destination
          <select value={activeLeftId} onChange={handleLeftChange}>
            {destinations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="swap-button"
          onClick={swap}
          aria-label="Swap compared destinations"
        >
          ⇄ Swap
        </button>

        <label>
          Second destination
          <select value={activeRightId} onChange={handleRightChange}>
            {destinations.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {first && second && (
        <div className="comparison">
          <ComparisonColumn destination={first} weather={firstWeather} />
          <ComparisonColumn destination={second} weather={secondWeather} />
        </div>
      )}
    </main>
  );
}

export default Compare;
