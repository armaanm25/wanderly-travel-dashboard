import { getSourceNote } from "../utils/weatherSource";

function getWeatherCategory(weather) {
    const condition = (weather || "").toLowerCase();

    if (condition.includes("thunderstorm")) return "thunderstorm";
    if (condition.includes("drizzle")) return "drizzle";
    if (condition.includes("rain")) return "rain";
    if (condition.includes("snow")) return "snow";
    if (
        condition.includes("mist") ||
        condition.includes("fog") ||
        condition.includes("haze") ||
        condition.includes("smoke") ||
        condition.includes("dust")
    ) {
        return "mist";
    }
    if (
        condition.includes("cloud") ||
        condition.includes("overcast")
    ) {
        return "clouds";
    }
    if (
        condition.includes("clear") ||
        condition.includes("sun")
    ) {
        return "clear";
    }

    return "default";
}

const weatherSymbols = {
    clear: "☀️",
    clouds: "☁️",
    rain: "🌧️",
    drizzle: "🌦️",
    thunderstorm: "⛈️",
    snow: "❄️",
    mist: "🌫️",
    default: "🌍"
};

function WeatherCard({
    temperature,
    weather,
    capital,
    sourceStatus,
    sourceCount
}) {
    const category = getWeatherCategory(weather);

    return (
        <section
            className={`weather-card weather-${category}`}
            aria-label={`Current weather in ${capital}`}
        >
            <span className="weather-icon" aria-hidden="true">
                {weatherSymbols[category]}
            </span>

            <span className="weather-temp">
                {temperature}°C
            </span>

            <span className="weather-desc">
                {weather} in {capital}
            </span>

            {sourceStatus && (
                <span className="weather-source-note">
                    {getSourceNote(sourceStatus, sourceCount)}
                </span>
            )}
        </section>
    );
}

export default WeatherCard;
