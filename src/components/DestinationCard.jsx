import { useState } from "react";
import { Link } from "react-router-dom";

import WeatherIcon from "./WeatherIcon";
import {
    BUDGETS,
    formatMonths,
    isInSeason
} from "../utils/destination";

function BookmarkIcon({ filled }) {
    return (
        <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4.2L5.5 20V5a1 1 0 0 1 1-1Z" />
        </svg>
    );
}

function ArrowIcon() {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    );
}

// Shows the photo, or the country's flag when there is no photo.
export function DestinationMedia({ destination, className = "" }) {
    const [photoFailed, setPhotoFailed] = useState(false);
    const { country } = destination;
    const showPhoto = destination.image && !photoFailed;

    if (showPhoto) {
        return (
            <img
                className={`destination-photo ${className}`}
                src={destination.image}
                alt={destination.name}
                loading="lazy"
                onError={() => setPhotoFailed(true)}
            />
        );
    }

    return country?.flagUrl ? (
        <img
            className={`destination-flag ${className}`}
            src={country.flagUrl}
            alt={`Flag of ${country.name}`}
            loading="lazy"
        />
    ) : (
        <span
            className={`destination-flag flag-placeholder ${className}`}
            role="img"
            aria-label={destination.name}
        >
            {country?.flag || <WeatherIcon name="globe" size={32} />}
        </span>
    );
}

// Card view is a rounded tile with an inset photo. List view is a compact
// horizontal row. Both show the same destination and use the same buttons.
function DestinationCard({
    destination,
    isShortlisted = false,
    onToggleShortlist,
    month,
    view = "card"
}) {
    const { country } = destination;
    const budget = BUDGETS[destination.budget];
    const inSeason = isInSeason(destination, month);
    const isList = view === "list";

    const subline = [
        country?.name,
        budget?.symbol,
        formatMonths(destination.bestMonths)
    ].filter(Boolean);

    const shortlistButton = onToggleShortlist && (
        <button
            type="button"
            className={`shortlist-toggle ${
                isShortlisted ? "is-shortlisted" : ""
            }`}
            onClick={() => onToggleShortlist(destination)}
            aria-pressed={isShortlisted}
            aria-label={
                isShortlisted
                    ? `Remove ${destination.name} from shortlist`
                    : `Add ${destination.name} to shortlist`
            }
            title={
                isShortlisted
                    ? "Remove from shortlist"
                    : "Add to shortlist"
            }
        >
            <BookmarkIcon filled={isShortlisted} />
        </button>
    );

    const detailsLink = (
        <Link
            to={`/destination/${destination.id}`}
            className="destination-go"
            aria-label={`View details for ${destination.name}`}
            title="View details"
        >
            <ArrowIcon />
        </Link>
    );

    if (isList) {
        return (
            <article
                className="destination-card is-list"
                data-region={country?.region}
            >
                <div className="destination-media">
                    <DestinationMedia destination={destination} />
                </div>

                <div className="destination-body">
                    <div className="destination-list-top">
                        {country?.region ? (
                            <span className="destination-region">
                                {country.region}
                            </span>
                        ) : (
                            <span />
                        )}

                        {shortlistButton}
                    </div>

                    <div className="destination-title">
                        <h2>{destination.name}</h2>

                        {country?.name && (
                            <p className="destination-country">
                                {country.name}
                                {budget ? ` · ${budget.symbol}` : ""}
                            </p>
                        )}
                    </div>

                    <div className="destination-list-bottom">
                        <span className="destination-month">
                            {formatMonths(destination.bestMonths)}
                        </span>

                        {inSeason && (
                            <span className="destination-month is-season">
                                In season
                            </span>
                        )}

                        {detailsLink}
                    </div>
                </div>
            </article>
        );
    }

    return (
        <article
            className="destination-card"
            data-region={country?.region}
        >
            <div className="destination-media">
                <DestinationMedia destination={destination} />

                {inSeason && (
                    <span className="destination-season">
                        In season
                    </span>
                )}

                {shortlistButton}
            </div>

            <div className="destination-body">
                <div className="destination-title">
                    <h2>{destination.name}</h2>

                    <p className="destination-country">
                        {country?.flagUrl && (
                            <img
                                className="destination-country-flag"
                                src={country.flagUrl}
                                alt=""
                                loading="lazy"
                            />
                        )}
                        {subline.join(" · ")}
                    </p>
                </div>

                {detailsLink}
            </div>
        </article>
    );
}

export default DestinationCard;
