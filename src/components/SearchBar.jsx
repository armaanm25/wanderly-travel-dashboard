function SearchBar({ placeholder, query, onQueryChange, onClear, autoFocus }) {
    return (
        <div className="search-bar">
            <input
                type="text"
                placeholder={placeholder}
                aria-label="Search destinations"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                autoFocus={autoFocus}
            />
            <button type="button" className="button" onClick={onClear}>
                Clear
            </button>
        </div>
    );
}

export default SearchBar;
