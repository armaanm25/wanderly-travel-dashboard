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
          <p className="trip-stars" aria-label={`${hotel.stars}-star property`}>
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

function HotelsPanel({ place }) {
  const [checkIn, setCheckIn] = useState(() => daysFromNow(30));
  const [checkOut, setCheckOut] = useState(() => daysFromNow(34));
  const [adults, setAdults] = useState(2);
  const [errors, setErrors] = useState({});
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [search, startSearch] = useSearch(searchHotels);

  const today = daysFromNow(0);

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};

    if (!checkIn) {
      nextErrors.checkIn = "Select a check-in date.";
    } else if (checkIn < today) {
      nextErrors.checkIn = "Check-in cannot be in the past.";
    }

    if (!checkOut) {
      nextErrors.checkOut = "Select a check-out date.";
    } else if (checkOut <= checkIn) {
      nextErrors.checkOut = "Check-out must be after check-in.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setVisible(PAGE_SIZE);

    startSearch({
      city: place.city,
      countryName: place.countryName,
      checkIn,
      checkOut,
      adults,
    });
  }

  const hotels = search.data?.hotels ?? [];

  return (
    <div>
      <form className="trip-form" onSubmit={handleSubmit} noValidate>
        <label>
          Check-in
          <input
            type="date"
            value={checkIn}
            min={today}
            onChange={(e) => {
              setCheckIn(e.target.value);
              setErrors((prev) => ({ ...prev, checkIn: "" }));
            }}
            required
            aria-invalid={Boolean(errors.checkIn)}
            aria-describedby={errors.checkIn ? "checkin-error" : undefined}
          />
          {errors.checkIn && (
            <span id="checkin-error" className="trip-field-error" role="alert">
              {errors.checkIn}
            </span>
          )}
        </label>

        <label>
          Check-out
          <input
            type="date"
            value={checkOut}
            min={checkIn || today}
            onChange={(e) => {
              setCheckOut(e.target.value);
              setErrors((prev) => ({ ...prev, checkOut: "" }));
            }}
            required
            aria-invalid={Boolean(errors.checkOut)}
            aria-describedby={errors.checkOut ? "checkout-error" : undefined}
          />
          {errors.checkOut && (
            <span id="checkout-error" className="trip-field-error" role="alert">
              {errors.checkOut}
            </span>
          )}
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
          Search hotels in {place.city}
        </button>
      </form>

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
          {offer.durationMinutes &&
            `${formatDuration(offer.durationMinutes)} · `}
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

function FlightsPanel({ place }) {
  const [from, setFrom] = useState("");
  const [departDate, setDepartDate] = useState(() => daysFromNow(30));
  const [returnDate, setReturnDate] = useState(() => daysFromNow(34));
  const [adults, setAdults] = useState(1);
  const [errors, setErrors] = useState({});
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [search, startSearch] = useSearch(searchFlights);

  const today = daysFromNow(0);

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};

    if (!from.trim()) {
      nextErrors.from = "Enter the city or airport you are flying from.";
    }

    if (!departDate) {
      nextErrors.departDate = "Select a departure date.";
    } else if (departDate < today) {
      nextErrors.departDate = "Departure date cannot be in the past.";
    }

    if (returnDate && returnDate <= departDate) {
      nextErrors.returnDate = "Return date must be after departure.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setVisible(PAGE_SIZE);

    startSearch({
      from: from.trim(),
      destinationCity: place.city,
      airportHint: place.airport,
      countryName: place.countryName,
      departDate,
      returnDate,
      adults,
    });
  }
  const offers = search.data?.offers ?? [];

  return (
    <div>
      <form className="trip-form" onSubmit={handleSubmit} noValidate>
        <label>
          Flying from
          <input
            type="text"
            value={from}
            placeholder="City or airport, e.g. New York"
            onChange={(e) => {
              setFrom(e.target.value);
              setErrors((prev) => ({ ...prev, from: "" }));
            }}
            required
            aria-invalid={Boolean(errors.from)}
            aria-describedby={errors.from ? "from-error" : undefined}
          />
          {errors.from && (
            <span id="from-error" className="trip-field-error" role="alert">
              {errors.from}
            </span>
          )}
        </label>

        <label>
          Depart
          <input
            type="date"
            value={departDate}
            min={today}
            onChange={(e) => {
              setDepartDate(e.target.value);
              setErrors((prev) => ({ ...prev, departDate: "" }));
            }}
            required
            aria-invalid={Boolean(errors.departDate)}
            aria-describedby={errors.departDate ? "depart-error" : undefined}
          />
          {errors.departDate && (
            <span id="depart-error" className="trip-field-error" role="alert">
              {errors.departDate}
            </span>
          )}
        </label>

        <label>
          Return (optional)
          <input
            type="date"
            value={returnDate}
            min={departDate || today}
            onChange={(e) => {
              setReturnDate(e.target.value);
              setErrors((prev) => ({ ...prev, returnDate: "" }));
            }}
            aria-invalid={Boolean(errors.returnDate)}
            aria-describedby={errors.returnDate ? "return-error" : undefined}
          />
          {errors.returnDate && (
            <span id="return-error" className="trip-field-error" role="alert">
              {errors.returnDate}
            </span>
          )}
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
          Search flights to {place.city}
        </button>
      </form>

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
          {search.data.usedBackup && (
            <p className="trip-backup-note" role="status">
              Google Flights did not respond, so these results come from our
              backup provider (Booking.com).
            </p>
          )}

          <p className="trip-summary">
            {offers.length} outbound flights from {search.data.origin} to{" "}
            {search.data.destination}, cheapest first. Economy,{" "}
            {BOOKING_CURRENCY}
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

// Render with key={place.city} so searches reset when the place changes.
function TripPlanner({ place }) {
  const [activeTab, setActiveTab] = useState("hotels");
  const [flightsOpened, setFlightsOpened] = useState(false);

  if (!place?.city) {
    return null;
  }

  function selectTab(id) {
    setActiveTab(id);

    if (id === "flights") {
      setFlightsOpened(true);
    }
  }

  return (
    <section
      className="trip-planner"
      aria-label={`Plan a trip to ${place.city}`}
    >
      <h2>Plan your trip to {place.city}</h2>
      <p className="news-intro">
        Search hotels and flights for {place.city}. Searches only run when you
        press the button.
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
        <HotelsPanel place={place} />
      </div>

      {flightsOpened && (
        <div hidden={activeTab !== "flights"}>
          <FlightsPanel place={place} />
        </div>
      )}
    </section>
  );
}

export default TripPlanner;
