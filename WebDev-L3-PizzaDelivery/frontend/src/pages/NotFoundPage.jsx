import { Link } from "react-router-dom";
import { Pizza } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="auth-page">
      <section className="auth-card center-stack">
        <Pizza size={40} className="card-icon" aria-hidden="true" />
        <h1>Page not found</h1>
        <p className="muted">This slice seems to be missing.</p>
        <Link to="/" className="btn btn-primary">
          Go home
        </Link>
      </section>
    </main>
  );
}
