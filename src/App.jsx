import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Explore from "./pages/Explore";
import CountryDetails from "./pages/CountryDetails";
import Shortlist from "./pages/Shortlist";
import Compare from "./pages/Compare";

import { fetchCountries } from "./api/countries";
import useShortlist from "./hooks/useShortlist";

function App() {
  const [query, setQuery] = useState("");

  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const {
    shortlistIds,
    shortlistedCountries,
    pendingCount,
    toggleShortlist,
  } = useShortlist(countries);

  const trimmedQuery = query.trim();
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchState, setSearchState] = useState({
    key: "",
    results: [],
    error: "",
  });

  const searching = trimmedQuery !== "" && searchState.key !== trimmedQuery;

  const retry = useCallback(() => setRetryCount((count) => count + 1), []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCountries() {
      setLoading(true);
      setError("");

      try {
        const data = await fetchCountries(controller.signal);
        setCountries(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadCountries();

    return () => controller.abort();
  }, [retryCount]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(trimmedQuery), 300);
    return () => clearTimeout(timer);
  }, [trimmedQuery]);

  useEffect(() => {
    if (!debouncedQuery) return undefined;

    const controller = new AbortController();

    fetchCountries(controller.signal, debouncedQuery)
      .then((results) =>
        setSearchState({ key: debouncedQuery, results, error: "" }),
      )
      .catch((err) => {
        if (err.name !== "AbortError") {
          setSearchState({
            key: debouncedQuery,
            results: [],
            error: err.message,
          });
        }
      });

    return () => controller.abort();
  }, [debouncedQuery]);

  useEffect(() => {
    if (!error) return undefined;

    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [error, retry]);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar query={query} onQueryChange={setQuery} />

        <Routes>
          <Route
            path="/"
            element={
              <Explore
                query={query}
                onClearSearch={() => setQuery("")}
                countries={countries}
                searchResults={
                  trimmedQuery && !searching && !searchState.error
                    ? searchState.results
                    : null
                }
                searching={searching}
                searchError={trimmedQuery && !searching ? searchState.error : ""}
                loading={loading}
                error={error}
                onRetry={retry}
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
              />
            }
          />

          <Route
            path="/country/:name"
            element={
              <CountryDetails
                countries={countries}
                loading={loading}
                error={error}
                onRetry={retry}
              />
            }
          />

          <Route
            path="/shortlist"
            element={
              <Shortlist
                countries={shortlistedCountries}
                shortlistIds={shortlistIds}
                pendingCount={pendingCount}
                onToggleShortlist={toggleShortlist}
                loading={loading}
                error={error}
                onRetry={retry}
              />
            }
          />

          <Route
            path="/compare"
            element={<Compare countries={shortlistedCountries} />}
          />
        </Routes>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
