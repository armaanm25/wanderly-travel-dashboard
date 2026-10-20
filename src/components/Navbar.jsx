import { Link, NavLink } from "react-router-dom";

function Navbar() {
    return (
        <nav>
            <Link to="/" className="nav-brand">
                Wanderly
            </Link>

            <div className="nav-links">
                <NavLink to="/" end>
                    Explore
                </NavLink>
                <NavLink to="/shortlist">Shortlist</NavLink>
                <NavLink to="/compare">Compare</NavLink>
            </div>
        </nav>
    );
}

export default Navbar;
