import { useParams, Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import {
  Spinner,
  ErrorState,
  PageHeader,
  Badge,
  criticalityTone,
  money,
} from "../components/ui.jsx";

export default function SupplierDetail() {
  const { id } = useParams();
  const { data, loading, error, refetch } = useFetch(`/suppliers/${id}`);

  if (loading) return <Spinner label="Loading supplier…" />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const { supplier, country, factories, components } = data;

  return (
    <>
      <PageHeader
        title={supplier.name}
        subtitle={`${country.name} · reliability ${Math.round(supplier.reliabilityScore * 100)}%`}
      >
        <div className="row-gap">
          <Link to="/suppliers" className="btn btn-ghost">
            ← All suppliers
          </Link>
          <Link
            to={`/impact?supplier=${supplier.id}`}
            className="btn btn-danger"
          >
            ⚡ Simulate disruption
          </Link>
        </div>
      </PageHeader>

      <div className="meta-grid">
        <div className="card">
          <div className="card-head">
            <h2>Profile</h2>
          </div>
          <dl className="dl">
            <dt>Tier</dt>
            <dd>
              <Badge tone="indigo">Tier {supplier.tier}</Badge>
            </dd>
            <dt>Country</dt>
            <dd>
              {country.name} (risk index {country.riskIndex})
            </dd>
            <dt>Factories</dt>
            <dd>
              {factories.length === 0
                ? "None on record"
                : factories.map((f) => (
                    <div key={f.id}>
                      {f.name} — capacity {f.capacity.toLocaleString()}/mo (
                      {f.locatedIn})
                    </div>
                  ))}
            </dd>
          </dl>
        </div>

        <div className="card">
          <div className="card-head">
            <h2>Components supplied</h2>
            <span className="muted">
              Component → SUPPLIED_BY → this supplier
            </span>
          </div>
          {components.length === 0 ? (
            <p className="muted">
              This supplier currently provides no components.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Component</th>
                    <th>Criticality</th>
                    <th>Lead time</th>
                    <th>Unit cost</th>
                    <th>Contract</th>
                  </tr>
                </thead>
                <tbody>
                  {components.map((c) => (
                    <tr key={c.id}>
                      <td className="strong">{c.name}</td>
                      <td>
                        <Badge tone={criticalityTone(c.criticality)}>
                          {c.criticality}
                        </Badge>
                      </td>
                      <td>{c.leadTimeDays} days</td>
                      <td>{money(c.unitCost)}</td>
                      <td>{c.contractStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
