// Line icons for weather conditions. Decorative: always paired with text.
const paths = {
  clear: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </>
  ),
  clouds: (
    <path d="M7 18.5h10.2a3.8 3.8 0 0 0 .5-7.57A5.6 5.6 0 0 0 6.9 9.7 4.4 4.4 0 0 0 7 18.5Z" />
  ),
  rain: (
    <>
      <path d="M7 15h10.2a3.6 3.6 0 0 0 .5-7.17A5.3 5.3 0 0 0 7 7.7 3.7 3.7 0 0 0 7 15Z" />
      <path d="M8.5 18.2l-1 2.3M12.5 18.2l-1 2.3M16.5 18.2l-1 2.3" />
    </>
  ),
  drizzle: (
    <>
      <path d="M7 15h10.2a3.6 3.6 0 0 0 .5-7.17A5.3 5.3 0 0 0 7 7.7 3.7 3.7 0 0 0 7 15Z" />
      <path d="M9 18.6v.01M12.5 19.8v.01M16 18.6v.01" />
    </>
  ),
  thunderstorm: (
    <>
      <path d="M7 14.5h10.2a3.6 3.6 0 0 0 .5-7.17A5.3 5.3 0 0 0 7 7.2a3.7 3.7 0 0 0 0 7.3Z" />
      <path d="m12.6 14.6-2.4 3.6h3l-1.4 3.2" />
    </>
  ),
  snow: (
    <>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="m9.6 4.6 2.4 1.8 2.4-1.8M9.6 19.4l2.4-1.8 2.4 1.8" />
    </>
  ),
  mist: (
    <path d="M4 8.5h12M7 12.5h13M4 16.5h10M16.5 16.5H20" />
  ),
  partly: (
    <>
      <path d="M8.5 5.2v1.4M3.6 10.3H5M4.9 6.7l1 1M12.3 6.7l-1 1" />
      <path d="M8.6 9.2a2.7 2.7 0 0 1 3.5 3.1" />
      <path d="M8.5 19h8.6a3.2 3.2 0 0 0 .4-6.37 4.7 4.7 0 0 0-9 .6A3.4 3.4 0 0 0 8.5 19Z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.8 2.7 2.8 15.3 0 18M12 3c-2.8 2.7-2.8 15.3 0 18" />
    </>
  ),
};

function WeatherIcon({ name = "globe", size = 28, className = "" }) {
  return (
    <svg
      className={`weather-glyph ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name] ?? paths.globe}
    </svg>
  );
}

export default WeatherIcon;
