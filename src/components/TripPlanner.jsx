import { useEffect, useRef, useState } from "react";

import { BOOKING_CURRENCY, searchHotels } from "../api/booking";
import { searchFlights } from "../api/googleFlights";
import ErrorBanner from "./ErrorBanner";
import LoadingState from "./LoadingState";

const PAGE_SIZE = 6;

const money = new Intl.NumberFormat("en", {
  style: "currency",
  currency: BOOKING_CURRENCY,
  maximumFractionDigits: 0,
});

const timeFormat = new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);

  return toInputDate(date);
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);

  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`;
}

// Runs one search at a time and cancels it when the panel goes away.
function useSearch(run) {
  const [state, setState] = useState({
    status: "idle",
    data: null,
    error: "",
  });
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function start(params) {
    controllerRef.current?.abort();

    const controller = new AbortController();
    controllerRef.current = controller;

    setState({ status: "loading", data: null, error: "" });

    try {
      const data = await run(params, controller.signal);
      setState({ status: "done", data, error: "" });
    } catch (err) {
      if (err.name !== "AbortError") {
        setState({ status: "error", data: null, error: err.message });
      }
    }
  }

  return [state, start];
}

/* ---------- Hotels ---------- */

function HotelCard({ hotel }) {
  return (
    <article className="trip-card">
      {hotel.photo && (
        <img
          className="trip-card-image"
          src={hotel.photo}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}

      <div className="trip-card-body">
        <h3>{hotel.name}</h3>

        {hotel.stars > 0 && (
          <p
            className="trip-stars"
            aria-label={`${hotel.stars}-star property`}
          >
            {"★".repeat(hotel.stars)}
          </p>
        )}

        <p className="trip-meta">
          {hotel.score
            ? `${hotel.score} ${hotel.scoreWord} · ${hotel.reviewCount.toLocaleString()} reviews`
            : "No reviews yet"}
        </p>
      </div>

      <div className="trip-card-price">
        {hotel.total != null ? (
          <>
            <strong>{money.format(hotel.total)}</strong>
            <span>
              total · {hotel.nights} night{hotel.nights === 1 ? "" : "s"}
            </span>
            <span>≈ {money.format(hotel.perNight)} / night</span>
          </>
        ) : (
          <span>Price unavailable</span>
        )}

        <a
          className="destination-link"
          href={hotel.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Book on Booking.com ↗
        </a>
      </div>
    </article>
  );
}

function HotelsPanel({ country }) {
  const [checkIn, setCheckIn] = useState(() => daysFromNow(30));
  const [checkOut, setCheckOut] = useState(() => daysFromNow(34));
  const [adults, setAdults] = useState(2);
  const [formError, setFormError] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [search, startSearch] = useSearch(searchHotels);

  function handleSubmit(event) {
    event.preventDefault();

    if (checkOut <= checkIn) {
      setFormError("Check-out must be after check-in.");
      return;
    }

    setFormError("");
    setVisible(PAGE_SIZE);
    startSearch({
      city: country.capital,
      countryName: country.name,
      checkIn,
      checkOut,
      adults,
    });
  }

  const today = daysFromNow(0);
  const hotels = search.data?.hotels ?? [];

  return (
    <div>
      <form className="trip-form" onSubmit={handleSubmit}>
        <label>
          Check-in
          <input
            type="date"
            value={checkIn}
            min={today}
            onChange={(e) => setCheckIn(e.target.value)}
            required
          />
        </label>

        <label>
          Check-out
          <input
            type="date"
            value={checkOut}
            min={checkIn || today}
            onChange={(e) => setCheckOut(e.target.value)}
            required
          />
        </label>

        <label>
          Guests
          <select
            value={adults}
            onChange={(e) => setAdults(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="destination-link trip-submit"
          disabled={search.status === "loading"}
        >
          Search hotels in {country.capital}
        </button>
      </form>

      {formError && (
        <p className="trip-form-error" role="alert">
          {formError}
        </p>
      )}

      {search.status === "loading" && (
        <LoadingState message="Searching hotels..." variant="compact" />
      )}

      {search.status === "error" && (
        <ErrorBanner
          compact
          title="Hotel search failed"
          message={search.error}
        />
      )}

      {search.status === "done" && hotels.length === 0 && (
        <p className="news-empty">
          No hotels found for those dates. Try different dates.
        </p>
      )}

      {hotels.length > 0 && (
        <>
          <p className="trip-summary">
            {hotels.length} stays in {search.data.destination}. Prices are in{" "}
            {BOOKING_CURRENCY} for the whole stay.
          </p>

          <div className="trip-list">
            {hotels.slice(0, visible).map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>

          {visible < hotels.length && (
            <button
              type="button"
              className="destination-link news-more"
              onClick={() => setVisible((count) => count + PAGE_SIZE)}
            >
              Show more hotels
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- Flights ---------- */

function FlightCard({ offer, roundTrip }) {
  return (
    <article className="trip-card flight-card">
      <div className="trip-card-body flight-leg">
        <div className="flight-leg-route">
          <strong>
            {offer.fromCode} → {offer.toCode}
          </strong>
          <span>
            {timeFormat.format(new Date(offer.departure))} –{" "}
            {timeFormat.format(new Date(offer.arrival))}
          </span>
        </div>

        <span className="flight-leg-detail">
          {offer.durationMinutes && `${formatDuration(offer.durationMinutes)} · `}
          {offer.stops === 0
            ? "Nonstop"
            : `${offer.stops} stop${offer.stops === 1 ? "" : "s"}${
                offer.via.length > 0 ? ` (${offer.via.join(", ")})` : ""
              }`}
          {offer.airlines.length > 0 && ` · ${offer.airlines.join(", ")}`}
        </span>
      </div>

      <div className="trip-card-price">
        <strong>{money.format(offer.price)}</strong>
        <span>{roundTrip ? "round trip" : "one way"}</span>
      </div>
    </article>
  );
}

function FlightsPanel({ country }) {
  const [from, setFrom] = useState("");
  const [departDate, setDepartDate] = useState(() => daysFromNow(30));
  const [returnDate, setReturnDate] = useState(() => daysFromNow(34));
  const [adults, setAdults] = useState(1);
  const [formError, setFormError] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [search, startSearch] = useSearch(searchFlights);

  function handleSubmit(event) {
    event.preventDefault();

    if (!from.trim()) {
      setFormError("Enter the city or airport you are flying from.");
      return;
    }

    if (returnDate && returnDate <= departDate) {
      setFormError("Return date must be after the departure date.");
      return;
    }

    setFormError("");
    setVisible(PAGE_SIZE);
    startSearch({
      from: from.trim(),
      destinationCity: country.capital,
      countryName: country.name,
      departDate,
      returnDate,
      adults,
    });
  }

  const today = daysFromNow(0);
  const offers = search.data?.offers ?? [];

  return (
    <div>
      <form className="trip-form" onSubmit={handleSubmit}>
        <label>
          Flying from
          <input
            type="text"
            value={from}
            placeholder="City or airport, e.g. New York"
            onChange={(e) => setFrom(e.target.value)}
            required
          />
        </label>

        <label>
          Depart
          <input
            type="date"
            value={departDate}
            min={today}
            onChange={(e) => setDepartDate(e.target.value)}
            required
          />
        </label>

        <label>
          Return (optional)
          <input
            type="date"
            value={returnDate}
            min={departDate || today}
            onChange={(e) => setReturnDate(e.target.value)}
          />
        </label>

        <label>
          Travellers
          <select
            value={adults}
            onChange={(e) => setAdults(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="destination-link trip-submit"
          disabled={search.status === "loading"}
        >
          Search flights to {country.capital}
        </button>
      </form>

      {formError && (
        <p className="trip-form-error" role="alert">
          {formError}
        </p>
      )}

      {search.status === "loading" && (
        <LoadingState message="Searching flights..." variant="compact" />
      )}

      {search.status === "error" && (
        <ErrorBanner
          compact
          title="Flight search failed"
          message={search.error}
        />
      )}

      {search.status === "done" && offers.length === 0 && (
        <p className="news-empty">
          No flights found for those dates. Try different dates or airports.
        </p>
      )}

      {offers.length > 0 && (
        <>
          <p className="trip-summary">
            {offers.length} outbound flights from {search.data.origin} to{" "}
            {search.data.destination}, cheapest first. Economy, {BOOKING_CURRENCY}
            {search.data.roundTrip &&
              ". Prices cover the round trip; choose your return flight when booking"}
            .{" "}
            <a
              href={search.data.googleFlightsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Book on Google Flights ↗
            </a>
          </p>

          <div className="trip-list">
            {offers.slice(0, visible).map((offer) => (
              <FlightCard
                key={offer.id}
                offer={offer}
                roundTrip={search.data.roundTrip}
              />
            ))}
          </div>

          {visible < offers.length && (
            <button
              type="button"
              className="destination-link news-more"
              onClick={() => setVisible((count) => count + PAGE_SIZE)}
            >
              Show more flights
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- Planner ---------- */

const TABS = [
  { id: "hotels", label: "Hotels" },
  { id: "flights", label: "Flights" },
];

// Render with key={country.id} so searches reset when the country changes.
function TripPlanner({ country }) {
  const [activeTab, setActiveTab] = useState("hotels");
  const [flightsOpened, setFlightsOpened] = useState(false);

  if (!country.capital || country.capital === "N/A") {
    return null;
  }

  function selectTab(id) {
    setActiveTab(id);

    if (id === "flights") {
      setFlightsOpened(true);
    }
  }

  return (
    <section className="trip-planner" aria-label={`Plan a trip to ${country.name}`}>
      <h2>Plan your trip to {country.name}</h2>
      <p className="news-intro">
        Search hotels and flights for {country.capital}. Searches only run
        when you press the button.
      </p>

      <div className="news-tabs" role="tablist" aria-label="Trip options">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`news-tab ${activeTab === tab.id ? "is-active" : ""}`}
            onClick={() => selectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div hidden={activeTab !== "hotels"}>
        <HotelsPanel country={country} />
      </div>

      {flightsOpened && (
        <div hidden={activeTab !== "flights"}>
          <FlightsPanel country={country} />
        </div>
      )}
    </section>
  );
}

export default TripPlanner;
