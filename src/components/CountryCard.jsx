import { Link } from "react-router-dom";

import WeatherIcon from "./WeatherIcon";

const compactNumber = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
});

function CountryCard({
    country,
    isShortlisted = false,
    onToggleShortlist
}) {
    const facts = [
        { label: "Capital", value: country.capital },
        {
            label: "Population",
            value: compactNumber.format(country.population)
        },
        { label: "Currency", value: country.currency },
        { label: "Region", value: country.region }
    ];

    return (
        <article
            className="destination-card"
            data-region={country.region}
        >
            <header className="destination-header">
                {country.flagUrl ? (
                    <img
                        className="destination-flag"
                        src={country.flagUrl}
                        alt={`Flag of ${country.name}`}
                        loading="lazy"
                        onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.nextElementSibling.style.display = "grid";
                        }}
                    />
                ) : null}

                <span
                    className="destination-flag flag-placeholder"
                    style={{
                        display: country.flagUrl ? "none" : "grid"
                    }}
                    role="img"
                    aria-label={`Flag unavailable for ${country.name}`}
                >
                    {country.flag || <WeatherIcon name="globe" size={22} />}
                </span>

                <div>
                    <h2>{country.name}</h2>
                    <span className="destination-region">
                        {country.region}
                    </span>
                </div>
            </header>

            <dl className="destination-facts">
                {facts.map((fact) => (
                    <div
                        key={fact.label}
                        className="destination-fact"
                    >
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                    </div>
                ))}
            </dl>

            <div className="destination-card-actions">
                <Link
                    to={`/country/${country.id}`}
                    className="destination-link"
                >
                    View details
                </Link>

                {onToggleShortlist && (
                    <button
                        type="button"
                        className={`shortlist-toggle ${
                            isShortlisted ? "is-shortlisted" : ""
                        }`}
                        onClick={() => onToggleShortlist(country)}
                        aria-pressed={isShortlisted}
                    >
                        {isShortlisted
                            ? "✓ Remove from Shortlist"
                            : "+ Add to Shortlist"}
                    </button>
                )}
            </div>
        </article>
    );
}

export default CountryCard;
