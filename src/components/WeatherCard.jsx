function WeatherCard({ temperature, weather }) {
    return (
        <div className={`weather-card weather-${weather.toLowerCase()}`}>

            <h2>Current Weather</h2>

            <p>{temperature}°C</p>
            <p>{weather}</p>

        </div>
    );
}

export default WeatherCard;