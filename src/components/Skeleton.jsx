export function SkeletonBlock({ className = "", style }) {
    return (
        <span
            className={`skeleton ${className}`}
            style={style}
            aria-hidden="true"
        />
    );
}

export function CountryCardSkeleton() {
    return (
        <div className="destination-card skeleton-card" aria-hidden="true">
            <div className="destination-media">
                <SkeletonBlock className="skeleton-flag" />
            </div>

            <div className="destination-body">
                <div className="skeleton-stack">
                    <SkeletonBlock className="skeleton-title" />
                    <SkeletonBlock className="skeleton-text skeleton-short" />
                </div>

                <div className="destination-facts">
                    <SkeletonBlock className="skeleton-fact" />
                    <SkeletonBlock className="skeleton-fact" />
                </div>

                <SkeletonBlock className="skeleton-button" />
            </div>
        </div>
    );
}

export function CountryGridSkeleton({ count = 6 }) {
    return (
        <div className="country-grid">
            {Array.from({ length: count }, (_, index) => (
                <CountryCardSkeleton key={index} />
            ))}
        </div>
    );
}

export function CountryDetailsSkeleton() {
    return (
        <div className="details-skeleton" aria-hidden="true">
            <div className="detail-header">
                <div className="skeleton-stack skeleton-grow">
                    <SkeletonBlock className="skeleton-text skeleton-short" />
                    <SkeletonBlock className="skeleton-heading" />
                    <SkeletonBlock className="skeleton-text" />
                </div>
                <SkeletonBlock className="skeleton-detail-flag" />
            </div>

            <SkeletonBlock className="skeleton-weather" />

            <div className="detail-facts">
                {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="detail-fact">
                        <SkeletonBlock className="skeleton-text" />
                        <SkeletonBlock className="skeleton-text" />
                    </div>
                ))}
            </div>
        </div>
    );
}
