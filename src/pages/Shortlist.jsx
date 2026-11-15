
import { useEffect } from "react";
import { Link } from "react-router-dom";

import { fetchDestinations } from "../api/wanderly";
import DestinationCard from "../components/DestinationCard";
import ViewToggle from "../components/ViewToggle";
import EmptyState from "../components/EmptyState";
import useShortlist from "../hooks/useShortlist";
import useViewMode from "../hooks/useViewMode";

function Shortlist() {
  const {
    shortlist: destinations,
    shortlistIds,
    toggleShortlist,
    refreshShortlist,
  } = useShortlist();
  const { state: viewState } = useViewMode();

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

            <div className="shortlist-heading-actions">
              <ViewToggle />

              {destinations.length >= 2 && (
                <Link to="/compare" className="destination-link">
                  Compare destinations
                </Link>
              )}
            </div>
          </div>

          <div
            className={`country-grid ${viewState.mode === "list" ? "is-list" : ""}`}
          >
            {destinations.map((destination) => (
              <DestinationCard
                key={destination.id}
                destination={destination}
                isShortlisted
                view={viewState.mode}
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
