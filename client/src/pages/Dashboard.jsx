import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import {
  Spinner,
  ErrorState,
  StatCard,
  PageHeader,
  Badge,
  criticalityTone,
} from "../components/ui.jsx";
import NetworkGraph from "../components/NetworkGraph.jsx";

export default function Dashboard() {
  const stats = useFetch("/graph/stats");
  const network = useFetch("/graph/network");
  const risk = useFetch("/risk/single-source");

  if (stats.loading || network.loading)
    return <Spinner label="Exploring the graph…" />;
  if (stats.error || network.error)
    return (
      <ErrorState
        message={stats.error || network.error}
        onRetry={() => {
          stats.refetch();
          network.refetch();
        }}
      />
    );

  const s = stats.data;
  const highRisk = (risk.data ?? [])
    .filter((r) => r.component.criticality === "high")
    .slice(0, 4);

  return (
    <>
      <PageHeader
        title="Supply chain overview"
        subtitle="6 products · 16 components · 10 suppliers across 9 countries — explore how they depend on each other."
      />
      <div className="stat-grid">
        <StatCard label="Products" value={s.products} accent="indigo" />
        <StatCard label="Components" value={s.components} accent="sky" />
        <StatCard label="Suppliers" value={s.suppliers} accent="amber" />
        <StatCard label="Countries" value={s.countries} accent="red" />
        <StatCard
          label="Supply links"
          value={s.supplyLinks}
          sub={`${s.containsLinks} BOM links`}
        />
      </div>

      <div className="dashboard-grid">
        <section className="card span-2">
          <div className="card-head">
            <h2>Dependency network</h2>
            <span className="muted">
              drag nodes · hover to trace · click products &amp; suppliers
            </span>
          </div>
          <NetworkGraph nodes={network.data.nodes} links={network.data.links} />
        </section>

        <div className="dash-side">
          <section className="card">
            <div className="card-head">
              <h2>Top risk signals</h2>
            </div>
            {risk.loading ? (
              <Spinner />
            ) : risk.error ? (
              <ErrorState message={risk.error} />
            ) : (
              <ul className="risk-list">
                {highRisk.map((r) => (
                  <li key={r.component.id}>
                    <div className="risk-row">
                      <strong>{r.component.name}</strong>
                      <Badge tone={criticalityTone(r.component.criticality)}>
                        {r.component.criticality}
                      </Badge>
                    </div>
                    <p className="muted small">
                      Sole source: {r.suppliers[0]} · used in {r.usedIn.length}{" "}
                      product{r.usedIn.length > 1 ? "s" : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/risk" className="btn btn-ghost full">
              Full risk report →
            </Link>
          </section>

          <section className="card cta-card">
            <h2>⚡ What if a supplier goes down?</h2>
            <p>
              Run a disruption scenario and see every affected product —
              including cascades through substitute parts.
            </p>
            <Link to="/impact" className="btn btn-primary full">
              Run impact analysis
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
