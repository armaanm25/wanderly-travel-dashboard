import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";

import Explore from "./pages/Explore";
import CountryDetails from "./pages/CountryDetails";
import Shortlist from "./pages/Shortlist";
import Compare from "./pages/Compare";

function App() {
    // Search text lives here so the header search and the Explore page share it
    const [query, setQuery] = useState("");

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
                            />
                        }
                    />
                    <Route path="/country/:name" element={<CountryDetails />} />
                    <Route path="/shortlist" element={<Shortlist />} />
                    <Route path="/compare" element={<Compare />} />
                </Routes>
            </div>
        </BrowserRouter>
    );
}

export default App;
