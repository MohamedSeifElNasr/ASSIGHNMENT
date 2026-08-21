import { Link } from "react-router-dom";

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p>{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box state-error" role="alert">
      <div className="state-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>{message || "Unexpected error."}</p>
      {onRetry && (
        <button className="btn btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", hint, to, cta }) {
  return (
    <div className="state-box">
      <div className="state-icon">🗂️</div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {to && (
        <Link className="btn btn-primary" to={to}>
          {cta || "Go"}
        </Link>
      )}
    </div>
  );
}

export function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function criticalityTone(c) {
  return c === "high" ? "danger" : c === "medium" ? "warning" : "success";
}

export function StatCard({ label, value, sub, accent }) {
  return (
    <div className={`stat-card${accent ? ` accent-${accent}` : ""}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export const money = (n) =>
  n == null
    ? "—"
    : `$${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
