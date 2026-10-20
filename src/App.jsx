import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";

import Explore from "./pages/Explore";
import CountryDetails from "./pages/CountryDetails";
import Shortlist from "./pages/Shortlist";
import Compare from "./pages/Compare";

function App() {
    return (
        <BrowserRouter>

            <Navbar />

            <Routes>
                <Route path="/" element={<Explore />} />
                <Route path="/country/:name" element={<CountryDetails />} />
                <Route path="/shortlist" element={<Shortlist />} />
                <Route path="/compare" element={<Compare />} />
            </Routes>

        </BrowserRouter>
    );
}

export default App;