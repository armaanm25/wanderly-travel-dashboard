import { fetchJson } from "./http";

const OPENWEATHER_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
const RAPIDAPI_KEY = import.meta.env.VITE_RAPIDAPI_KEY;
const RAPIDAPI_HOST =
    import.meta.env.VITE_RAPIDAPI_WEATHER_HOST || "open-weather13.p.rapidapi.com";
const WEATHER167_HOST =
    import.meta.env.VITE_RAPIDAPI_WEATHER167_HOST ||
    "weather-api167.p.rapidapi.com";

function validateCity(city) {
    if (!city || city === "N/A") {
        throw new Error("Capital city is unavailable.");
    }
}

function toReading(data) {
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

async function fetchOpenWeather(city, countryCode, signal) {
    if (!OPENWEATHER_KEY) {
        throw new Error("OpenWeatherMap API key is missing.");
    }

    const params = new URLSearchParams({
        q: `${city},${countryCode}`,
        appid: OPENWEATHER_KEY,
        units: "metric"
    });

    const { response, data } = await fetchJson(
        `https://api.openweathermap.org/data/2.5/weather?${params}`,
        { signal }
    );

    if (!response.ok || !data?.main) {
        throw new Error(
            data?.message || "Unable to retrieve weather information."
        );
    }

    return toReading(data);
}

// RapidAPI's open-weather13 returns imperial units (°F, mph).
async function fetchRapidApiWeather(city, countryCode, signal) {
    if (!RAPIDAPI_KEY) {
        throw new Error("RapidAPI key is missing.");
    }

    const params = new URLSearchParams({
        city: `${city},${countryCode}`,
        lang: "EN"
    });

    const { response, data } = await fetchJson(
        `https://${RAPIDAPI_HOST}/city?${params}`,
        {
            headers: {
                "x-rapidapi-key": RAPIDAPI_KEY,
                "x-rapidapi-host": RAPIDAPI_HOST
            },
            signal
        }
    );

    if (!response.ok || !data?.main) {
        throw new Error(
            data?.message || "Unable to retrieve weather information."
        );
    }

    const toCelsius = (f) => (f - 32) * (5 / 9);

    return toReading({
        ...data,
        main: {
            ...data.main,
            temp: toCelsius(data.main.temp),
            feels_like: toCelsius(data.main.feels_like)
        },
        wind: { ...data.wind, speed: data.wind.speed * 0.44704 }
    });
}

// RapidAPI's weather-api167 returns Kelvin and m/s.
async function fetchWeather167(city, countryCode, signal) {
    if (!RAPIDAPI_KEY) {
        throw new Error("RapidAPI key is missing.");
    }

    const params = new URLSearchParams({ place: `${city},${countryCode}` });

    const { response, data } = await fetchJson(
        `https://${WEATHER167_HOST}/api/weather/current?${params}`,
        {
            headers: {
                "x-rapidapi-key": RAPIDAPI_KEY,
                "x-rapidapi-host": WEATHER167_HOST
            },
            signal
        }
    );

    if (!response.ok || !data?.main) {
        throw new Error(
            data?.message || "Unable to retrieve weather information."
        );
    }

    return toReading({
        name: data.name,
        main: {
            temp: data.main.temprature - 273.15,
            feels_like: data.main.temprature_feels_like - 273.15,
            humidity: data.main.humidity
        },
        weather: data.weather,
        wind: { speed: data.wind.speed }
    });
}

const FIELDS = ["temperature", "feelsLike", "humidity", "windSpeed"];

function mergeReadings(readings) {
    const [primary] = readings;
    const merged = { ...primary };
    let differed = false;

    FIELDS.forEach((field) => {
        const values = readings.map((reading) => reading[field]);
        const agree = values.every(
            (value) => Math.round(value) === Math.round(values[0])
        );

        if (!agree) {
            differed = true;
            const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
            merged[field] =
                field === "windSpeed"
                    ? Math.round(mean * 10) / 10
                    : Math.round(mean);
        }
    });

    return {
        ...merged,
        sourceStatus: differed ? "averaged" : "verified",
        sourceCount: readings.length
    };
}

export async function fetchCurrentWeather(city, countryCode, signal) {
    validateCity(city);

    const results = await Promise.allSettled([
        fetchOpenWeather(city, countryCode, signal),
        fetchRapidApiWeather(city, countryCode, signal),
        fetchWeather167(city, countryCode, signal)
    ]);

    if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
    }

    const readings = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

    if (readings.length === 0) {
        throw results[0].reason;
    }

    if (readings.length === 1) {
        return { ...readings[0], sourceStatus: "single", sourceCount: 1 };
    }

    return mergeReadings(readings);
}
