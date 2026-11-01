function EmptyGraphic({ variant }) {
    return (
        <svg
            className="empty-state-graphic"
            width="140"
            height="112"
            viewBox="0 0 140 112"
            fill="none"
            aria-hidden="true"
        >
            <ellipse
                cx="70"
                cy="102"
                rx="44"
                ry="6"
                className="empty-graphic-shadow"
            />
            <circle cx="64" cy="52" r="38" className="empty-graphic-globe" />
            <path
                d="M30 46c10 4 18 2 24-4s14-8 22-4 14 2 20-2"
                className="empty-graphic-line"
            />
            <path
                d="M28 62c8-3 16 0 22 6s16 6 24 0 16-6 24-2"
                className="empty-graphic-line"
            />
            <path
                d="M64 14c-12 12-12 64 0 76M64 14c12 12 12 64 0 76"
                className="empty-graphic-line"
            />

            {variant === "search" && (
                <g>
                    <circle
                        cx="100"
                        cy="70"
                        r="16"
                        className="empty-graphic-lens"
                    />
                    <path
                        d="m112 82 12 12"
                        className="empty-graphic-handle"
                    />
                    <path
                        d="M94 70h12"
                        className="empty-graphic-accent"
                    />
                </g>
            )}

            {variant === "saved" && (
                <g>
                    <circle
                        cx="102"
                        cy="72"
                        r="18"
                        className="empty-graphic-lens"
                    />
                    <path
                        d="M102 82s-9-5.6-9-12.4a4.8 4.8 0 0 1 9-2.4 4.8 4.8 0 0 1 9 2.4c0 6.8-9 12.4-9 12.4z"
                        className="empty-graphic-heart"
                    />
                </g>
            )}

            {variant === "location" && (
                <g>
                    <path
                        d="M102 94s-16-14-16-27a16 16 0 0 1 32 0c0 13-16 27-16 27z"
                        className="empty-graphic-lens"
                    />
                    <path
                        d="M97 62l10 10M107 62l-10 10"
                        className="empty-graphic-accent"
                    />
                </g>
            )}
        </svg>
    );
}

function EmptyState({ title, message, variant = "search", children }) {
    return (
        <div className="empty-state">
            <EmptyGraphic variant={variant} />
            <h2>{title}</h2>
            {message && <p>{message}</p>}
            {children && <div className="empty-state-actions">{children}</div>}
        </div>
    );
}

export default EmptyState;
