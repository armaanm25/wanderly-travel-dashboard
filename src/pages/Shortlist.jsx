import { Link } from "react-router-dom";

import CountryCard from "../components/CountryCard";
import LoadingState from "../components/LoadingState";
import ErrorBanner from "../components/ErrorBanner";
import EmptyState from "../components/EmptyState";
import { CountryGridSkeleton } from "../components/Skeleton";

function Shortlist({
    countries,
    shortlistIds,
    pendingCount = 0,
    onToggleShortlist,
    loading,
    error,
    onRetry
}) {
    const hasSavedItems = shortlistIds.length > 0;
    const waitingForData = loading && pendingCount > 0;

    return (
        <main>
            <h1>My Shortlist</h1>

            <p>
                Keep track of destinations you may want to visit.
            </p>

            {!loading && error && hasSavedItems && (
                <ErrorBanner
                    compact={countries.length > 0}
                    title={
                        countries.length > 0
                            ? "Showing your saved details"
                            : "Unable to load destinations"
                    }
                    message={
                        countries.length > 0
                            ? `Live country data couldn't be refreshed. ${error}`
                            : error
                    }
                    onRetry={onRetry}
                />
            )}

            {!hasSavedItems && (
                <EmptyState
                    variant="saved"
                    title="Your shortlist is empty"
                    message="Explore destinations and add the countries you are interested in visiting."
                >
                    <Link to="/" className="destination-link">
                        Explore destinations
                    </Link>
                </EmptyState>
            )}

            {waitingForData && countries.length === 0 && (
                <LoadingState
                    message="Loading your shortlisted destinations..."
                    variant="inline"
                >
                    <CountryGridSkeleton
                        count={Math.min(pendingCount, 3)}
                    />
                </LoadingState>
            )}

            {!loading && !error && hasSavedItems && countries.length === 0 && (
                <EmptyState
                    variant="saved"
                    title="Saved destinations unavailable"
                    message="The destinations on your shortlist are no longer listed. Explore to find new ones."
                >
                    <Link to="/" className="destination-link">
                        Explore destinations
                    </Link>
                </EmptyState>
            )}

            {countries.length > 0 && (
                <>
                    <div className="shortlist-heading">
                        <p>
                            {countries.length} destination
                            {countries.length === 1 ? "" : "s"} saved
                        </p>

                        {countries.length >= 2 && (
                            <Link
                                to="/compare"
                                className="destination-link"
                            >
                                Compare destinations
                            </Link>
                        )}
                    </div>

                    <div className="country-grid">
                        {countries.map((country) => (
                            <CountryCard
                                key={country.id}
                                country={country}
                                isShortlisted={shortlistIds.includes(country.id)}
                                onToggleShortlist={onToggleShortlist}
                            />
                        ))}
                    </div>
                </>
            )}
        </main>
    );
}

export default Shortlist;
