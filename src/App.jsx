import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Footer from "./components/Footer";
import Navbar from "./components/Navbar";

import Compare from "./pages/Compare";
import CountryDetails from "./pages/CountryDetails";
import DestinationDetails from "./pages/DestinationDetails";
import Explore from "./pages/Explore";
import Shortlist from "./pages/Shortlist";

import useShortlist from "./hooks/useShortlist";

function App() {
  const [query, setQuery] = useState("");

  const { shortlist, shortlistIds, toggleShortlist, refreshShortlist } =
    useShortlist();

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
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
              />
            }
          />

          <Route
            path="/destination/:id"
            element={
              <DestinationDetails
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
              />
            }
          />

          <Route
            path="/country/:id"
            element={
              <CountryDetails
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
              />
            }
          />

          <Route
            path="/shortlist"
            element={
              <Shortlist
                destinations={shortlist}
                shortlistIds={shortlistIds}
                onToggleShortlist={toggleShortlist}
                onRefresh={refreshShortlist}
              />
            }
          />

          <Route
            path="/compare"
            element={<Compare destinations={shortlist} />}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
