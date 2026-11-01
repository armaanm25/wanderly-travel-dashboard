function FilterBar({ regions, selectedRegion, onRegionChange }) {
    return (
        <div className="filter-bar">
            <label>
                Region:

                <select
                    value={selectedRegion}
                    onChange={(e) => onRegionChange(e.target.value)}
                >
                    <option value="">All Regions</option>

                    {regions.map((region) => (
                        <option key={region} value={region}>
                            {region}
                        </option>
                    ))}
                </select>
            </label>
        </div>
    );
}

export default FilterBar;
