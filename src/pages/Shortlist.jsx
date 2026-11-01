import { Link } from "react-router-dom";
import CountryCard from "../components/CountryCard";

function Shortlist({
    countries,
    shortlistIds,
    onToggleShortlist,
    loading,
    error,
    onRetry
}) {
    return (
        <main>
            <h1>My Shortlist</h1>

            <p>
                Keep track of destinations you may want to visit.
            </p>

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

            {loading && (
                <div className="loading-panel" role="status">
                    <span className="loading-spinner" aria-hidden="true" />
                    <p>Loading your shortlisted destinations...</p>
                </div>
            )}

            {!loading && !error && countries.length === 0 && (
                <div className="shortlist-empty">
                    <h2>Your shortlist is empty</h2>
                    <p>
                        Explore destinations and add the countries you are
                        interested in visiting.
                    </p>
                    <Link to="/" className="destination-link">
                        Explore destinations
                    </Link>
                </div>
            )}

            {!loading && !error && countries.length > 0 && (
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
