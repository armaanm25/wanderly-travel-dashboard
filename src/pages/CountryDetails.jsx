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

    const facts = [
        { label: "Capital", value: country.capital },
        { label: "Population", value: country.population.toLocaleString() },
        { label: "Currency", value: country.currency },
        { label: "Languages", value: country.languages.join(", ") }
    ];

    return (
        <main>
            <header className="detail-header" data-region={country.region}>
                <div>
                    <span className="detail-region">{country.region}</span>
                    <h1 className="detail-title">{country.name}</h1>
                    <p className="detail-intro">
                        Explore information and current weather for this destination.
                    </p>
                </div>

                <img
                    className="detail-flag"
                    src={`https://flagcdn.com/${country.code}.svg`}
                    alt={`Flag of ${country.name}`}
                />
            </header>

            <WeatherCard
                temperature={country.temperature}
                weather={country.weather}
                capital={country.capital}
            />

            <dl className="detail-facts">
                {facts.map((fact) => (
                    <div key={fact.label} className="detail-fact">
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                    </div>
                ))}
            </dl>
        </main>
    );
}

export default CountryDetails;
