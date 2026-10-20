function FilterBar({ regions }) {
    return (
        <div className="filter-bar">

            <label>
                Region:

                <select>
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