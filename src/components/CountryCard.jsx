import { Link } from "react-router-dom";

function CountryCard({ country }) {
    return (
        <div className="country-card" data-region={country.region}>

            <div className="country-flag">
                {country.flag}
            </div>

            <span className="region-badge">{country.region}</span>

            <h2>{country.name}</h2>

            <p>Capital: {country.capital}</p>
            <p>Region: {country.region}</p>
            <p>Weather: {country.temperature}°C</p>

            <Link to={`/country/${country.id}`}>
                View Details
            </Link>

        </div>
    );
}

export default CountryCard;