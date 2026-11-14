import {
    BUDGETS,
    MONTHS,
    SORT_LABELS,
    STYLE_LABELS
} from "../utils/destination";

const FALLBACK_REGIONS = ["Africa", "Americas", "Asia", "Europe", "Oceania"];

function withCount(label, count) {
    return count == null ? label : `${label} (${count})`;
}

function FilterBar({ filters, options, onChange, onReset }) {
    const regions =
        options?.regions ??
        FALLBACK_REGIONS.map((value) => ({ value, count: null }));

    const styles =
        options?.styles ??
        Object.keys(STYLE_LABELS).map((value) => ({ value, count: null }));

    const budgets =
        options?.budgets ??
        Object.keys(BUDGETS).map((value) => ({ value: Number(value), count: null }));

    const activeCount = ["region", "month", "style", "budget"].filter(
        (key) => filters[key]
    ).length;

    return (
        <div className="filter-bar" role="group" aria-label="Filter destinations">
            <label className="filter-field">
                <span>Region</span>
                <select
                    value={filters.region}
                    onChange={(e) => onChange("region", e.target.value)}
                >
                    <option value="">All regions</option>
                    {regions.map((region) => (
                        <option key={region.value} value={region.value}>
                            {withCount(region.value, region.count)}
                        </option>
                    ))}
                </select>
            </label>

            <label className="filter-field">
                <span>When</span>
                <select
                    value={filters.month}
                    onChange={(e) => onChange("month", e.target.value)}
                >
                    <option value="">Any month</option>
                    {MONTHS.map((month, index) => (
                        <option key={month} value={index + 1}>
                            Great in {month}
                        </option>
                    ))}
                </select>
            </label>

            <label className="filter-field">
                <span>Style</span>
                <select
                    value={filters.style}
                    onChange={(e) => onChange("style", e.target.value)}
                >
                    <option value="">Any style</option>
                    {styles.map((style) => (
                        <option key={style.value} value={style.value}>
                            {withCount(
                                STYLE_LABELS[style.value] ?? style.value,
                                style.count
                            )}
                        </option>
                    ))}
                </select>
            </label>

            <label className="filter-field">
                <span>Budget</span>
                <select
                    value={filters.budget}
                    onChange={(e) => onChange("budget", e.target.value)}
                >
                    <option value="">Any budget</option>
                    {budgets.map((budget) => (
                        <option key={budget.value} value={budget.value}>
                            {withCount(
                                `${BUDGETS[budget.value]?.symbol} ${BUDGETS[budget.value]?.label}`,
                                budget.count
                            )}
                        </option>
                    ))}
                </select>
            </label>

            <label className="filter-field">
                <span>Sort by</span>
                <select
                    value={filters.sort}
                    onChange={(e) => onChange("sort", e.target.value)}
                >
                    {Object.entries(SORT_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
            </label>

            {activeCount > 0 && (
                <button
                    type="button"
                    className="filter-reset"
                    onClick={onReset}
                >
                    Clear {activeCount} filter{activeCount === 1 ? "" : "s"}
                </button>
            )}
        </div>
    );
}

export default FilterBar;
