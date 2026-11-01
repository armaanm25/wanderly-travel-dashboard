import { fetchJson } from "./http";

const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

export async function fetchCurrentWeather(city, countryCode, signal) {
    if (!API_KEY) {
        throw new Error("OpenWeatherMap API key is missing.");
    }

    if (!city || city === "N/A") {
        throw new Error("Capital city is unavailable.");
    }

    const params = new URLSearchParams({
        q: `${city},${countryCode}`,
        appid: API_KEY,
        units: "metric"
    });

    const { response, data } = await fetchJson(
        `https://api.openweathermap.org/data/2.5/weather?${params}`,
        { signal }
    );

    if (!response.ok || !data) {
        throw new Error(
            data?.message || "Unable to retrieve weather information."
        );
    }

    return {
        city: data.name,
        temperature: Math.round(data.main.temp),
        feelsLike: Math.round(data.main.feels_like),
        condition: data.weather[0].main,
        description: data.weather[0].description,
        icon: data.weather[0].icon,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed
    };
}
