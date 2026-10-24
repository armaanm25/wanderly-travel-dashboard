const weatherSymbols = {
    Clear: "☀️",
    Cloudy: "☁️",
    Rain: "🌧️"
};

function WeatherCard({ temperature, weather, capital }) {
    return (
        <section className={`weather-card weather-${weather.toLowerCase()}`}>
            <span className="weather-icon" aria-hidden="true">
                {weatherSymbols[weather]}
            </span>

            <span className="weather-temp">{temperature}°C</span>

            <span className="weather-desc">
                {weather} in {capital}
            </span>
        </section>
    );
}

export default WeatherCard;
