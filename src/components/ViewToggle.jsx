import useViewMode from "../hooks/useViewMode";

function GridIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  );
}

const OPTIONS = [
  { mode: "card", label: "Card view", Icon: GridIcon },
  { mode: "list", label: "List view", Icon: ListIcon },
];

function ViewToggle() {
  const { state, dispatch } = useViewMode();

  return (
    <div className="view-toggle" role="group" aria-label="Choose layout">
      {OPTIONS.map(({ mode, label, Icon }) => (
        <button
          key={mode}
          type="button"
          className={state.mode === mode ? "is-active" : ""}
          aria-pressed={state.mode === mode}
          aria-label={label}
          title={label}
          onClick={() => dispatch({ type: "set", mode })}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}

export default ViewToggle;
