import sampleCountries from "../data/sampleCountries";
import CountryCard from "../components/CountryCard";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";

function Explore() {
    const regions = ["Asia", "Europe", "Americas"];

    return (
        <main>
            <h1>Explore Destinations</h1>

            <p>
                Discover countries, weather, and destinations around the world.
            </p>

            <SearchBar
                placeholder="Search countries or destinations..."
            />

            <FilterBar regions={regions} />

            <div className="country-grid">
                {sampleCountries.map((country) => (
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