import { useParams } from "react-router-dom";
import sampleCountries from "../data/sampleCountries";
import WeatherCard from "../components/WeatherCard";

function CountryDetails() {
    const { name } = useParams();

    const country = sampleCountries.find(
        (country) => country.id === name
    );

    if (!country) {
        return (
            <main>
                <h1>Country not found</h1>
                <p>We couldn't find that destination.</p>
            </main>
        );
    }

    return (
        <main>
            <h1>
                {country.flag} {country.name}
            </h1>

            <p>
                Explore information and current weather for this destination.
            </p>

            <div className="country-card">
                <h2>Country Information</h2>

                <p>Capital: {country.capital}</p>
                <p>Region: {country.region}</p>
                <p>
                    Population:{" "}
                    {country.population.toLocaleString()}
                </p>
                <p>Currency: {country.currency}</p>
                <p>
                    Languages: {country.languages.join(", ")}
                </p>
            </div>

            <WeatherCard
                temperature={country.temperature}
                weather={country.weather}
            />
        </main>
    );
}

export default CountryDetails;