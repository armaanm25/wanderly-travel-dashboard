function LoadingState({ message = "Loading...", variant = "panel", children }) {
    return (
        <div
            className={`loading-state-block loading-${variant}`}
            role="status"
            aria-live="polite"
        >
            <div className="loading-indicator">
                <span className="loading-spinner" aria-hidden="true" />
                <p>{message}</p>
            </div>

            {children}
        </div>
    );
}

export default LoadingState;
