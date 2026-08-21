import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import {
  Spinner,
  ErrorState,
  EmptyState,
  PageHeader,
  Badge,
  criticalityTone,
} from "../components/ui.jsx";

export default function RiskReport() {
  const singleSource = useFetch("/risk/single-source");
  const suppliers = useFetch("/suppliers");

  if (singleSource.loading || suppliers.loading)
    return <Spinner label="Scanning the graph for risks…" />;
  if (singleSource.error || suppliers.error)
    return (
      <ErrorState
        message={singleSource.error || suppliers.error}
        onRetry={() => {
          singleSource.refetch();
          suppliers.refetch();
        }}
      />
    );

  const rows = singleSource.data;
  const highCount = rows.filter(
    (r) => r.component.criticality === "high",
  ).length;
  const maxProducts = Math.max(...suppliers.data.map((s) => s.productCount), 1);

  return (
    <>
      <PageHeader
        title="Risk report"
        subtitle={`Graph-derived exposure analysis — ${rows.length} single-sourced components, ${highCount} of them high-criticality.`}
      />

      <div className="card">
        <div className="card-head">
          <h2>Single-sourced components</h2>
          <span className="muted">
            count(SUPPLIED_BY) = 1 — no fallback if the supplier fails
          </span>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            title="No single-source risk"
            hint="Every component has at least two suppliers. Nice."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Criticality</th>
                  <th>Sole supplier</th>
                  <th>Products relying on it</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.component.id}>
                    <td className="strong">{r.component.name}</td>
                    <td>
                      <Badge tone={criticalityTone(r.component.criticality)}>
                        {r.component.criticality}
                      </Badge>
                    </td>
                    <td>{r.suppliers[0]}</td>
                    <td>
                      <div className="chips">
                        {r.usedIn.map((p) => (
                          <Link
                            key={p.id}
                            className="chip"
                            to={`/products/${p.id}`}
                          >
                            {p.name}
                          </Link>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Supplier concentration</h2>
          <span className="muted">
            How much of the portfolio hangs on each supplier
          </span>
        </div>
        <ul className="concentration">
          {suppliers.data.map((s) => (
            <li key={s.id}>
              <Link to={`/suppliers/${s.id}`} className="strong">
                {s.name}
              </Link>
              <div className="meter grow">
                <div
                  className="meter-fill"
                  style={{ width: `${(s.productCount / maxProducts) * 100}%` }}
                />
              </div>
              <span className="muted small">{s.productCount} products</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
