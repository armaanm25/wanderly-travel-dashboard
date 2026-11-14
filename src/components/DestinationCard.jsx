import { useState } from "react";
import { Link } from "react-router-dom";

import WeatherIcon from "./WeatherIcon";
import {
    BUDGETS,
    STYLE_LABELS,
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

function DestinationCard({
    destination,
    isShortlisted = false,
    onToggleShortlist,
    month
}) {
    const { country } = destination;
    const budget = BUDGETS[destination.budget];
    const inSeason = isInSeason(destination, month);

    return (
        <article
            className="destination-card"
            data-region={country?.region}
        >
            <div className="destination-media">
                <DestinationMedia destination={destination} />

                {country?.region && (
                    <span className="destination-region">
                        {country.region}
                    </span>
                )}

                {inSeason && (
                    <span className="destination-season">
                        In season
                    </span>
                )}

                {onToggleShortlist && (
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
                )}
            </div>

            <div className="destination-body">
                <div className="destination-title">
                    <h2>{destination.name}</h2>

                    {country?.name && (
                        <p className="destination-country">
                            {country.flagUrl && (
                                <img
                                    className="destination-country-flag"
                                    src={country.flagUrl}
                                    alt=""
                                    loading="lazy"
                                />
                            )}
                            {country.name}
                        </p>
                    )}
                </div>

                {destination.blurb && (
                    <p className="destination-blurb">{destination.blurb}</p>
                )}

                {destination.tags?.length > 0 && (
                    <ul className="tag-list" aria-label="Travel styles">
                        {destination.tags.slice(0, 3).map((tag) => (
                            <li key={tag} className="tag">
                                {STYLE_LABELS[tag] ?? tag}
                            </li>
                        ))}
                    </ul>
                )}

                <dl className="destination-facts">
                    <div className="destination-fact">
                        <dt>Best time</dt>
                        <dd>{formatMonths(destination.bestMonths)}</dd>
                    </div>
                    <div className="destination-fact">
                        <dt>Budget</dt>
                        <dd>
                            {budget ? (
                                <>
                                    <span aria-hidden="true">
                                        {budget.symbol}
                                    </span>{" "}
                                    <span className="budget-label">
                                        {budget.label}
                                    </span>
                                </>
                            ) : (
                                "Not rated"
                            )}
                        </dd>
                    </div>
                </dl>

                <Link
                    to={`/destination/${destination.id}`}
                    className="destination-link"
                >
                    View details
                    <ArrowIcon />
                </Link>
            </div>
        </article>
    );
}

export default DestinationCard;
