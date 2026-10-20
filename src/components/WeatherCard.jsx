function WeatherCard({ temperature, weather }) {
    return (
        <div className="weather-card">

            <h2>Current Weather</h2>

            <p>{temperature}°C</p>
            <p>{weather}</p>

        </div>
    );
}

export default WeatherCard;