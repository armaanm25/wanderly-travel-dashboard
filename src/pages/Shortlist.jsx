import sampleCountries from "../data/sampleCountries";
import CountryCard from "../components/CountryCard";

function Shortlist() {
    const shortlistedCountries = [
        sampleCountries[0],
        sampleCountries[1]
    ];

    return (
        <main>
            <h1>My Shortlist</h1>

            <p>
                Keep track of destinations you may want to visit.
            </p>

            <div className="country-grid">
                {shortlistedCountries.map((country) => (
                    <CountryCard
                        key={country.id}
                        country={country}
                    />
                ))}
            </div>
        </main>
    );
}

export default Shortlist;