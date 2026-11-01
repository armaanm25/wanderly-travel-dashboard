function getPageItems(page, totalPages) {
    const pages = new Set([1, totalPages, page - 1, page, page + 1]);
    const sorted = [...pages]
        .filter((p) => p >= 1 && p <= totalPages)
        .sort((a, b) => a - b);

    const items = [];

    sorted.forEach((p, index) => {
        if (index > 0 && p - sorted[index - 1] > 1) {
            items.push(`gap-${p}`);
        }

        items.push(p);
    });

    return items;
}

function Pagination({ page, totalPages, onPageChange }) {
    if (totalPages <= 1) return null;

    return (
        <nav className="pagination" aria-label="Destinations pages">
            <button
                type="button"
                className="pagination-button"
                onClick={() => onPageChange(page - 1)}
                disabled={page === 1}
            >
                ← Previous
            </button>

            <div className="pagination-pages">
                {getPageItems(page, totalPages).map((item) =>
                    typeof item === "string" ? (
                        <span
                            key={item}
                            className="pagination-gap"
                            aria-hidden="true"
                        >
                            …
                        </span>
                    ) : (
                        <button
                            key={item}
                            type="button"
                            className={`pagination-button pagination-number ${
                                item === page ? "is-current" : ""
                            }`}
                            onClick={() => onPageChange(item)}
                            aria-label={`Page ${item}`}
                            aria-current={item === page ? "page" : undefined}
                        >
                            {item}
                        </button>
                    )
                )}
            </div>

            <button
                type="button"
                className="pagination-button"
                onClick={() => onPageChange(page + 1)}
                disabled={page === totalPages}
            >
                Next →
            </button>
        </nav>
    );
}

export default Pagination;
