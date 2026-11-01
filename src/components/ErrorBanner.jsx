function ErrorBanner({
    title = "Something went wrong",
    message,
    onRetry,
    retryLabel = "Try again",
    compact = false
}) {
    return (
        <div
            className={`error-banner ${compact ? "error-banner-compact" : ""}`}
            role="alert"
        >
            <span className="error-banner-icon" aria-hidden="true">
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7.5v5.5" />
                    <path d="M12 16.5h.01" />
                </svg>
            </span>

            <div className="error-banner-body">
                <h2>{title}</h2>
                {message && <p>{message}</p>}
            </div>

            {onRetry && (
                <button
                    type="button"
                    className="error-banner-retry"
                    onClick={onRetry}
                >
                    {retryLabel}
                </button>
            )}
        </div>
    );
}

export default ErrorBanner;
