import { useMemo, useState } from "react";

import CountryCard from "../components/CountryCard";
import FilterBar from "../components/FilterBar";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";
import { CountryGridSkeleton } from "../components/Skeleton";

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

    const regionText = selectedRegion ? ` in ${selectedRegion}` : "";

    const noResultsMessage = searchText
        ? `Nothing matches “${searchText}”${regionText}. Try a different country, capital, language or currency.`
        : `There are no destinations listed${regionText}.`;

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
                <LoadingState
                    message="Loading destinations..."
                    variant="inline"
                >
                    <CountryGridSkeleton count={6} />
                </LoadingState>
            )}

            {!loading && error && (
                <ErrorBanner
                    title="Unable to load destinations"
                    message={error}
                    onRetry={onRetry}
                />
            )}

            {!loading && !error && countries.length === 0 && (
                <EmptyState
                    variant="location"
                    title="No destinations available"
                    message="The country service didn't return any destinations right now."
                >
                    <button
                        type="button"
                        className="destination-link"
                        onClick={onRetry}
                    >
                        Refresh destinations
                    </button>
                </EmptyState>
            )}

            {!loading &&
                !error &&
                countries.length > 0 &&
                shown.length === 0 && (
                    <EmptyState
                        variant="search"
                        title="No countries found"
                        message={noResultsMessage}
                    >
                        {searchText && (
                            <button
                                type="button"
                                className="destination-link"
                                onClick={onClearSearch}
                            >
                                Clear search
                            </button>
                        )}

                        {selectedRegion && (
                            <button
                                type="button"
                                className="destination-link"
                                onClick={() => setSelectedRegion("")}
                            >
                                Show all regions
                            </button>
                        )}
                    </EmptyState>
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
