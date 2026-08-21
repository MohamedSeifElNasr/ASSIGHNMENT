import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="state-box">
      <div className="state-icon">🧭</div>
      <h3>Page not found</h3>
      <p>That node doesn't exist in this graph.</p>
      <Link to="/" className="btn btn-primary">
        Back to overview
      </Link>
    </div>
  );
}
