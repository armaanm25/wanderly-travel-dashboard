import sampleCountries from "../data/sampleCountries";

function Compare() {
    const firstCountry = sampleCountries[0];
    const secondCountry = sampleCountries[1];

    return (
        <main>
            <h1>Compare Destinations</h1>

            <p>
                Compare two destinations side by side.
            </p>

            <div className="comparison">

                <div>
                    <h2>
                        {firstCountry.flag} {firstCountry.name}
                    </h2>

                    <p>Capital: {firstCountry.capital}</p>
                    <p>Region: {firstCountry.region}</p>
                    <p>
                        Population:{" "}
                        {firstCountry.population.toLocaleString()}
                    </p>
                    <p>Currency: {firstCountry.currency}</p>
                    <p>
                        Weather: {firstCountry.temperature}°C
                    </p>
                </div>

                <div>
                    <h2>
                        {secondCountry.flag} {secondCountry.name}
                    </h2>

                    <p>Capital: {secondCountry.capital}</p>
                    <p>Region: {secondCountry.region}</p>
                    <p>
                        Population:{" "}
                        {secondCountry.population.toLocaleString()}
                    </p>
                    <p>Currency: {secondCountry.currency}</p>
                    <p>
                        Weather: {secondCountry.temperature}°C
                    </p>
                </div>

            </div>
        </main>
    );
}

export default Compare;