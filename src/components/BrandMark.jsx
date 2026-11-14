// Wanderly mark: a map pin with a compass star cut out of it.
function BrandMark({ size = 28, className = "" }) {
  return (
    <svg
      className={`brand-mark ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M24 6.5a12.5 12.5 0 0 1 12.5 12.5c0 7.2-6.2 12.2-12.5 21-6.3-8.8-12.5-13.8-12.5-21A12.5 12.5 0 0 1 24 6.5Z M24 11.5 26.3 16.7 31.5 19 26.3 21.3 24 26.5 21.7 21.3 16.5 19 21.7 16.7Z"
      />
      <ellipse
        cx="24"
        cy="43.4"
        rx="7"
        ry="1.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export default BrandMark;
