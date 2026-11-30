// Search box + status and priority filters.
export default function FilterBar({ filters, onChange }) {
  function set(patch) {
    onChange({ ...filters, ...patch });
  }
  return (
    <div className="filter-bar">
      <input
        className="search-input"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
        placeholder="Search tasks..."
        aria-label="Search tasks"
      />
      <select value={filters.status} onChange={(e) => set({ status: e.target.value })} aria-label="Filter by status">
        <option value="all">All statuses</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
      </select>
      <select value={filters.priority} onChange={(e) => set({ priority: e.target.value })} aria-label="Filter by priority">
        <option value="all">All priorities</option>
        <option>High</option>
        <option>Medium</option>
        <option>Low</option>
      </select>
    </div>
  );
}
