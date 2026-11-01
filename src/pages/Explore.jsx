import { useMemo, useState } from "react";

import CountryCard from "../components/CountryCard";
import FilterBar from "../components/FilterBar";

function normalizeSearch(value) {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function Explore({
    query = "",
    onClearSearch,
    countries,
    loading,
    error,
    onRetry,
    shortlistIds,
    onToggleShortlist
}) {
    const [selectedRegion, setSelectedRegion] = useState("");

    const regions = [
        "Africa",
        "Americas",
        "Asia",
        "Antarctic",
        "Europe",
        "Oceania"
    ];

    // Filter the live country data by search term and selected region.
    const shown = useMemo(() => {
        const searchText = normalizeSearch(query);
        const searchWords = searchText.split(/\s+/).filter(Boolean);

        return countries.filter((country) => {
            const matchesRegion =
                selectedRegion === "" ||
                country.region === selectedRegion;

            const searchableText = normalizeSearch(
                (country.searchTerms ?? []).join(" ")
            );

            const matchesSearch = searchWords.every((word) =>
                searchableText.includes(word)
            );

            return matchesRegion && matchesSearch;
        });
    }, [countries, query, selectedRegion]);

    const searchText = query.trim();

    return (
        <main>
            <h1>Explore Destinations</h1>

            <p>
                Discover countries, weather, and destinations around the world.
            </p>

            <FilterBar
                regions={regions}
                selectedRegion={selectedRegion}
                onRegionChange={setSelectedRegion}
            />

            {searchText && !loading && !error && (
                <div className="search-status">
                    <span>
                        {shown.length} result(s) for “{searchText}”
                    </span>

                    <button type="button" onClick={onClearSearch}>
                        Clear search
                    </button>
                </div>
            )}

            {loading && (
                <div className="loading-panel" role="status">
                    <span className="loading-spinner" aria-hidden="true" />
                    <p>Loading destinations...</p>
                </div>
            )}

            {!loading && error && (
                <div className="error-state" role="alert">
                    <h2>Unable to load destinations</h2>
                    <p>{error}</p>

                    <button
                        type="button"
                        className="button"
                        onClick={onRetry}
                    >
                        Try again
                    </button>
                </div>
            )}

            {!loading && !error && shown.length === 0 && (
                <p className="no-results">
                    {searchText
                        ? `No destinations found matching "${searchText}".`
                        : "No destinations are currently available."}
                </p>
            )}

            {!loading && !error && shown.length > 0 && (
                <div className="country-grid">
                    {shown.map((country) => (
                        <CountryCard
                            key={country.id}
                            country={country}
                            isShortlisted={shortlistIds.includes(country.id)}
                            onToggleShortlist={onToggleShortlist}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}

export default Explore;
