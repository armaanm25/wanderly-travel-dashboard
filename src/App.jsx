import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";

import Explore from "./pages/Explore";
import CountryDetails from "./pages/CountryDetails";
import Shortlist from "./pages/Shortlist";
import Compare from "./pages/Compare";

import { fetchCountries } from "./api/countries";

const SHORTLIST_STORAGE_KEY = "wanderly-shortlist";

function getSavedShortlist() {
  try {
    const saved = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function App() {
  const [query, setQuery] = useState("");

  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [shortlistIds, setShortlistIds] = useState(getSavedShortlist);

  // Fetch live country data once for the application.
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

  // Keep the shortlist saved between visits and page refreshes.
  useEffect(() => {
    localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlistIds));
  }, [shortlistIds]);

  function toggleShortlist(countryId) {
    setShortlistIds((currentIds) => {
      if (currentIds.includes(countryId)) {
        return currentIds.filter((id) => id !== countryId);
      }

      return [...currentIds, countryId];
    });
  }

  const shortlistedCountries = useMemo(
    () => countries.filter((country) => shortlistIds.includes(country.id)),
    [countries, shortlistIds],
  );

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
                loading={loading}
                error={error}
                onRetry={() => setRetryCount((count) => count + 1)}
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
              />
            }
          />

          <Route path="/country/:name" element={<CountryDetails />} />

          <Route
            path="/shortlist"
            element={
              <Shortlist
                countries={shortlistedCountries}
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
                loading={loading}
                error={error}
                onRetry={() => setRetryCount((count) => count + 1)}
              />
            }
          />

          <Route
            path="/compare"
            element={<Compare countries={shortlistedCountries} />}
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
