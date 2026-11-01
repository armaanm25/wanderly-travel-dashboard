import { useMemo, useState } from "react";

import Pagination from "../components/Pagination";
import CountryCard from "../components/CountryCard";
import FilterBar from "../components/FilterBar";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";
import { CountryGridSkeleton } from "../components/Skeleton";

const PAGE_SIZE = 12;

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
    searchResults = null,
    searching = false,
    searchError = "",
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

    // Search runs on the API; fall back to local filtering if it fails.
    const shown = useMemo(() => {
        const searchText = normalizeSearch(query);
        const searchWords = searchText.split(/\s+/).filter(Boolean);
        const useApiResults = searchResults !== null;

        return (useApiResults ? searchResults : countries).filter(
            (country) => {
                const matchesRegion =
                    selectedRegion === "" ||
                    country.region === selectedRegion;

                if (useApiResults) {
                    return matchesRegion;
                }

                const searchableText = normalizeSearch(
                    (country.searchTerms ?? []).join(" ")
                );

                const matchesSearch = searchWords.every((word) =>
                    searchableText.includes(word)
                );

                return matchesRegion && matchesSearch;
            }
        );
    }, [countries, searchResults, query, selectedRegion]);

    const searchText = query.trim();

    // Page resets to 1 whenever the search or region changes.
    const filterKey = `${searchText}|${selectedRegion}`;
    const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
    const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
    const page = Math.min(
        pageState.key === filterKey ? pageState.page : 1,
        totalPages
    );
    const pageItems = shown.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    function handlePageChange(nextPage) {
        setPageState({ key: filterKey, page: nextPage });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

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

            {searchText && !loading && !error && !searching && (
                <div className="search-status">
                    <span>
                        {shown.length} result(s) for “{searchText}”
                    </span>

                    <button type="button" onClick={onClearSearch}>
                        Clear search
                    </button>
                </div>
            )}

            {searchText && !loading && !error && searchError && (
                <ErrorBanner
                    compact
                    title="Search service unavailable"
                    message={`Showing locally filtered results instead. ${searchError}`}
                />
            )}

            {!loading && !error && searching && (
                <LoadingState
                    message={`Searching for “${searchText}”...`}
                    variant="inline"
                >
                    <CountryGridSkeleton count={6} />
                </LoadingState>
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
                !searching &&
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

            {!loading && !error && !searching && shown.length > 0 && (
                <>
                    <div className="country-grid">
                        {pageItems.map((country) => (
                            <CountryCard
                                key={country.id}
                                country={country}
                                isShortlisted={shortlistIds.includes(country.id)}
                                onToggleShortlist={onToggleShortlist}
                            />
                        ))}
                    </div>

                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </>
            )}
        </main>
    );
}

export default Explore;
