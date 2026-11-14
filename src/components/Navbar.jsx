import { useState } from "react";
import {
    Link,
    NavLink,
    useLocation,
    useNavigate
} from "react-router-dom";

import BrandMark from "./BrandMark";
import SearchBar from "./SearchBar";
import useTheme from "../hooks/useTheme";

function Navbar({ query, onQueryChange }) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const { theme, toggleTheme } = useTheme();
    const isDark = theme === "dark";

    const navigate = useNavigate();
    const location = useLocation();

    function handleQueryChange(value) {
        onQueryChange(value);

        if (location.pathname !== "/") {
            navigate("/");
        }
    }

    function closeMenu() {
        setMenuOpen(false);
    }

    function handleKeyDown(e) {
        if (e.key === "Escape") {
            setSearchOpen(false);
            setMenuOpen(false);
        }
    }

    return (
        <header className="site-header" onKeyDown={handleKeyDown}>
            <nav className="navbar">
                <Link to="/" className="nav-brand" onClick={closeMenu}>
                    <BrandMark size={30} className="nav-logo" />
                    <span className="nav-brand-text">Wanderly</span>
                </Link>

                <div
                    className={`nav-links ${menuOpen ? "menu-open" : ""}`}
                    id="primary-navigation"
                >
                    <NavLink to="/" end onClick={closeMenu}>
                        Explore
                    </NavLink>

                    <NavLink to="/shortlist" onClick={closeMenu}>
                        Shortlist
                    </NavLink>

                    <NavLink to="/compare" onClick={closeMenu}>
                        Compare
                    </NavLink>
                </div>

                <div className="nav-actions">
                    <button
                        type="button"
                        className="icon-button"
                        aria-label="Search destinations"
                        aria-expanded={searchOpen}
                        aria-controls="search-drawer"
                        onClick={() => setSearchOpen((open) => !open)}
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

                    <button
                        type="button"
                        className="icon-button theme-toggle"
                        aria-label={
                            isDark
                                ? "Switch to light theme"
                                : "Switch to dark theme"
                        }
                        title={isDark ? "Light theme" : "Dark theme"}
                        onClick={toggleTheme}
                    >
                        {isDark ? (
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
                                <circle cx="12" cy="12" r="4" />
                                <path d="M12 2v2" />
                                <path d="M12 20v2" />
                                <path d="m4.93 4.93 1.41 1.41" />
                                <path d="m17.66 17.66 1.41 1.41" />
                                <path d="M2 12h2" />
                                <path d="M20 12h2" />
                                <path d="m6.34 17.66-1.41 1.41" />
                                <path d="m19.07 4.93-1.41 1.41" />
                            </svg>
                        ) : (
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
                                <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
                            </svg>
                        )}
                    </button>

                    <Link
                        to="/shortlist"
                        className="icon-button shortlist-button"
                        aria-label="Go to shortlist"
                        onClick={closeMenu}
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

                    <button
                        type="button"
                        className="icon-button menu-toggle"
                        aria-label={menuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={menuOpen}
                        aria-controls="primary-navigation"
                        onClick={() => setMenuOpen((open) => !open)}
                    >
                        {menuOpen ? (
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                            >
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        ) : (
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                            >
                                <path d="M4 6h16" />
                                <path d="M4 12h16" />
                                <path d="M4 18h16" />
                            </svg>
                        )}
                    </button>
                </div>
            </nav>

            {searchOpen && (
                <div className="search-drawer" id="search-drawer">
                    <SearchBar
                        placeholder="Search a city, island, country or style..."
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
