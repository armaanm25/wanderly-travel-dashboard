import { useParams } from "react-router-dom";
import sampleCountries from "../data/sampleCountries";
import WeatherCard from "../components/WeatherCard";

function CountryDetails() {

    const { name } = useParams();

    const country = sampleCountries.find(
        (country) => country.id === name
    );

    if (!country) {
        return <h1>Country not found</h1>;
    }

    return (
        <main>

            <h1>
                {country.flag} {country.name}
            </h1>

            <p>Capital: {country.capital}</p>
            <p>Region: {country.region}</p>
            <p>Population: {country.population.toLocaleString()}</p>
            <p>Currency: {country.currency}</p>

            <WeatherCard
                temperature={country.temperature}
                weather={country.weather}
            />

        </main>
    );
}

export default CountryDetails;