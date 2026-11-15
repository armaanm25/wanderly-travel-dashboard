
import { useEffect } from "react";
import { Link } from "react-router-dom";

import { fetchDestinations } from "../api/wanderly";
import DestinationCard from "../components/DestinationCard";
import EmptyState from "../components/EmptyState";
import useShortlist from "../hooks/useShortlist";

function Shortlist() {
  const {
    shortlist: destinations,
    shortlistIds,
    toggleShortlist,
    refreshShortlist,
  } = useShortlist();

  const idsKey = shortlistIds.join(",");

  // Saved copies render straight away; fresher data replaces them quietly.
  useEffect(() => {
    if (!idsKey) return undefined;

    const controller = new AbortController();

    fetchDestinations({ ids: idsKey, pageSize: 48 }, controller.signal)
      .then((data) => refreshShortlist(data.items))
      .catch(() => {
        // Offline or server down: keep showing the saved copies.
      });

    return () => controller.abort();
  }, [idsKey, refreshShortlist]);

  return (
    <main>
      <h1>My shortlist</h1>

      <p>Keep track of the places you want to visit.</p>

      {destinations.length === 0 && (
        <EmptyState
          variant="saved"
          title="Your shortlist is empty"
          message="Tap the bookmark on any destination to save it here."
        >
          <Link to="/" className="destination-link">
            Explore destinations
          </Link>
        </EmptyState>
      )}

      {destinations.length > 0 && (
        <>
          <div className="shortlist-heading">
            <p>
              {destinations.length} destination
              {destinations.length === 1 ? "" : "s"} saved
            </p>

            {destinations.length >= 2 && (
              <Link to="/compare" className="destination-link">
                Compare destinations
              </Link>
            )}
          </div>

          <div className="country-grid">
            {destinations.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
                isShortlisted
                onToggleShortlist={toggleShortlist}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default Shortlist;
