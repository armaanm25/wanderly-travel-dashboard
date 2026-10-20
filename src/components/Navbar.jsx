import { Link } from "react-router-dom";

function Navbar() {
    return (
        <nav>
            <Link to="/">Wanderly</Link>

            <div>
                <Link to="/">Explore</Link>
                <Link to="/shortlist">Shortlist</Link>
                <Link to="/compare">Compare</Link>
            </div>
        </nav>
    );
}

export default Navbar;