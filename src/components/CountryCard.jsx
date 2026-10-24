import { Link } from "react-router-dom";

// Compact formatter: 125700000 -> "125.7M"
const compactNumber = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
});

function CountryCard({ country }) {
    const facts = [
        { label: "Capital", value: country.capital },
        { label: "Weather", value: `${country.temperature}°C` },
        { label: "Population", value: compactNumber.format(country.population) },
        { label: "Currency", value: country.currency }
    ];

    return (
        <article className="destination-card" data-region={country.region}>

            <header className="destination-header">
                <img
                    className="destination-flag"
                    src={`https://flagcdn.com/${country.code}.svg`}
                    alt={`Flag of ${country.name}`}
                    loading="lazy"
                />

                <div>
                    <h2>{country.name}</h2>
                    <span className="destination-region">{country.region}</span>
                </div>
            </header>

            <dl className="destination-facts">
                {facts.map((fact) => (
                    <div key={fact.label} className="destination-fact">
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                    </div>
                ))}
            </dl>

            <Link to={`/country/${country.id}`} className="destination-link">
                View details
            </Link>

        </article>
    );
}

export default CountryCard;
