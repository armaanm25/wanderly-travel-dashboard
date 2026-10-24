import sampleCountries from "../data/sampleCountries";
import CountryCard from "../components/CountryCard";
import FilterBar from "../components/FilterBar";

function Explore({ query, onClearSearch }) {
    const regions = ["Asia", "Europe", "Americas"];

    const searchText = query.trim();

    // Derived list: the full array is never changed, only what is displayed
    const shown = sampleCountries.filter((country) =>
        [country.name, country.capital, country.region].some((field) =>
            field.toLowerCase().includes(searchText.toLowerCase())
        )
    );

    return (
        <main>
            <h1>Explore Destinations</h1>

            <p>
                Discover countries, weather, and destinations around the world.
            </p>

            <FilterBar regions={regions} />

            {searchText && (
                <div className="search-status">
                    <span>Results for “{searchText}”</span>
                    <button type="button" onClick={onClearSearch}>
                        Clear search
                    </button>
                </div>
            )}

            {shown.length === 0 && (
                <p className="no-results">No destinations found.</p>
            )}

            <div className="country-grid">
                {shown.map((country) => (
                    <CountryCard
                        key={country.id}
                        country={country}
                    />
                ))}
            </div>
        </main>
    );
}

export default Explore;
