import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { fetchDestinations, fetchFilters } from "../api/wanderly";
import DestinationCard from "../components/DestinationCard";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import FilterBar from "../components/FilterBar";
import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import { CountryGridSkeleton } from "../components/Skeleton";
import {
    BUDGETS,
    MONTHS,
    STYLE_LABELS,
    currentMonth
} from "../utils/destination";

const PAGE_SIZE = 12;
const FILTER_KEYS = ["region", "month", "style", "budget", "sort"];

function useDebouncedValue(value, delay) {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
}

function Explore({
    query = "",
    onClearSearch,
    shortlistIds,
    onToggleShortlist
}) {
    const [searchParams, setSearchParams] = useSearchParams();
    const searchText = useDebouncedValue(query.trim(), 300);

    const filters = {
        region: searchParams.get("region") ?? "",
        month: searchParams.get("month") ?? "",
        style: searchParams.get("style") ?? "",
        budget: searchParams.get("budget") ?? "",
        sort: searchParams.get("sort") ?? "popular"
    };
    const page = Number(searchParams.get("page")) || 1;

    const [options, setOptions] = useState(null);
    const [retryCount, setRetryCount] = useState(0);
    const [result, setResult] = useState({ key: "", data: null, error: "" });

    // The server does the searching, filtering, sorting and paging.
    const request = {
        q: searchText,
        ...filters,
        forMonth: currentMonth(),
        page,
        pageSize: PAGE_SIZE
    };
    const requestKey = `${JSON.stringify(request)}#${retryCount}`;
    const loading = result.key !== requestKey;

    useEffect(() => {
        const controller = new AbortController();

        fetchFilters(controller.signal)
            .then(setOptions)
            .catch(() => {
                // The filter bar falls back to its built-in options.
            });

        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const params = JSON.parse(
            requestKey.slice(0, requestKey.lastIndexOf("#"))
        );

        fetchDestinations(params, controller.signal)
            .then((data) => setResult({ key: requestKey, data, error: "" }))
            .catch((err) => {
                if (err.name !== "AbortError") {
                    setResult({ key: requestKey, data: null, error: err.message });
                }
            });

        return () => controller.abort();
    }, [requestKey]);

    function updateParams(changes) {
        setSearchParams(
            (current) => {
                const next = new URLSearchParams(current);

                Object.entries(changes).forEach(([key, value]) => {
                    if (value === "" || value == null) next.delete(key);
                    else next.set(key, String(value));
                });

                if (next.get("sort") === "popular") next.delete("sort");
                if (next.get("page") === "1") next.delete("page");

                return next;
            },
            { replace: true }
        );
    }

    function handleFilterChange(key, value) {
        updateParams({ [key]: value, page: "" });
    }

    function resetFilters() {
        updateParams(
            Object.fromEntries(
                [...FILTER_KEYS, "page"].map((key) => [key, ""])
            )
        );
    }

    function handlePageChange(nextPage) {
        updateParams({ page: nextPage });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const data = loading ? null : result.data;
    const error = loading ? "" : result.error;
    const items = data?.items ?? [];
    const badgeMonth = Number(filters.month) || currentMonth();
    const hasFilters = ["region", "month", "style", "budget"].some(
        (key) => filters[key]
    );

    const summary = [
        filters.style && `for ${STYLE_LABELS[filters.style]?.toLowerCase()}`,
        filters.month && `great in ${MONTHS[Number(filters.month) - 1]}`,
        filters.region && `in ${filters.region}`,
        filters.budget &&
            `on a ${BUDGETS[filters.budget]?.label.toLowerCase()} budget`
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <main>
            <h1>Explore destinations</h1>

            <p>
                Cities, islands and national parks around the world. Filter
                by when you want to go, your travel style and your budget.
            </p>

            <FilterBar
                filters={filters}
                options={options}
                onChange={handleFilterChange}
                onReset={resetFilters}
            />

            {data && (
                <div className="search-status" aria-live="polite">
                    <span>
                        {data.total} destination{data.total === 1 ? "" : "s"}
                        {summary ? ` ${summary}` : ""}
                        {searchText ? ` matching “${searchText}”` : ""}
                    </span>

                    {searchText && (
                        <button type="button" onClick={onClearSearch}>
                            Clear search
                        </button>
                    )}
                </div>
            )}

            {loading && (
                <LoadingState
                    message={
                        searchText
                            ? `Searching for “${searchText}”...`
                            : "Loading destinations..."
                    }
                    variant="inline"
                >
                    <CountryGridSkeleton count={6} />
                </LoadingState>
            )}

            {error && (
                <ErrorBanner
                    title="Unable to load destinations"
                    message={`${error} Make sure the Wanderly server is running (npm run dev).`}
                    onRetry={() => setRetryCount((count) => count + 1)}
                />
            )}

            {data && items.length === 0 && (
                <EmptyState
                    variant="search"
                    title="No destinations found"
                    message={
                        searchText
                            ? `Nothing matches “${searchText}”${hasFilters ? " with these filters" : ""}. Try a city, island, country or a style like “beach”.`
                            : "No destinations match these filters. Try widening your search."
                    }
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

                    {hasFilters && (
                        <button
                            type="button"
                            className="destination-link"
                            onClick={resetFilters}
                        >
                            Clear filters
                        </button>
                    )}
                </EmptyState>
            )}

            {items.length > 0 && (
                <>
                    <div className="country-grid">
                        {items.map((destination) => (
                            <DestinationCard
                                key={destination.id}
                                destination={destination}
                                month={badgeMonth}
                                isShortlisted={shortlistIds.includes(
                                    destination.id
                                )}
                                onToggleShortlist={onToggleShortlist}
                            />
                        ))}
                    </div>

                    <Pagination
                        page={data.page}
                        totalPages={data.totalPages}
                        onPageChange={handlePageChange}
                    />
                </>
            )}
        </main>
    );
}

export default Explore;
