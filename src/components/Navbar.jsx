import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import SearchBar from "./SearchBar";

function Navbar({ query, onQueryChange }) {
    const [searchOpen, setSearchOpen] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    function handleQueryChange(value) {
        onQueryChange(value);

        // Searching from any other page jumps to the results on Explore
        if (location.pathname !== "/") {
            navigate("/");
        }
    }

    function handleKeyDown(e) {
        if (e.key === "Escape") {
            setSearchOpen(false);
        }
    }

    return (
        <header className="site-header">
            <nav>
                <Link to="/" className="nav-brand">
                    <span className="nav-logo" aria-hidden="true">W</span>
                    <span className="nav-brand-text">Wanderly</span>
                </Link>

                <div className="nav-links">
                    <NavLink to="/" end>
                        Explore
                    </NavLink>
                    <NavLink to="/shortlist">Shortlist</NavLink>
                    <NavLink to="/compare">Compare</NavLink>
                </div>

                <div className="nav-actions">
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Search destinations"
                        aria-expanded={searchOpen}
                        onClick={() => setSearchOpen(!searchOpen)}
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>
                    </button>

                    <Link
                        to="/shortlist"
                        className="icon-button"
                        aria-label="Go to shortlist"
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
                        </svg>
                    </Link>
                </div>
            </nav>

            {searchOpen && (
                <div className="search-drawer" onKeyDown={handleKeyDown}>
                    <SearchBar
                        placeholder="Search countries or destinations..."
                        query={query}
                        onQueryChange={handleQueryChange}
                        onClear={() => onQueryChange("")}
                        autoFocus
                    />
                </div>
            )}
        </header>
    );
}

export default Navbar;
