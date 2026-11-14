import BrandMark from "./BrandMark";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <span className="footer-brand">
          <BrandMark size={24} />
          Wanderly
        </span>

        <p className="footer-note">
          Country data from REST Countries. Destination photos from Wikipedia
          and Wikimedia Commons. Weather, flights, hotels and news from
          OpenWeather, Booking.com, Google Flights, Reuters and Google News.
          Built for ISTE 340.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
