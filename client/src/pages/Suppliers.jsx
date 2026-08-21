import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import {
  Spinner,
  ErrorState,
  EmptyState,
  PageHeader,
  Badge,
} from "../components/ui.jsx";

const MAX_PRODUCTS = 6;

export default function Suppliers() {
  const { data, loading, error, refetch } = useFetch("/suppliers");

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Ranked by how many products depend on them — concentration is risk."
      />
      {loading && <Spinner label="Loading suppliers…" />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data && data.length === 0 && (
        <EmptyState
          title="No suppliers yet"
          hint="Run the seed script first."
        />
      )}
      {data && data.length > 0 && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Tier</th>
                  <th>Country</th>
                  <th>Reliability</th>
                  <th>Components</th>
                  <th>Products depending</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link className="strong" to={`/suppliers/${s.id}`}>
                        {s.name}
                      </Link>
                    </td>
                    <td>
                      <Badge tone={s.tier === 1 ? "indigo" : "neutral"}>
                        Tier {s.tier}
                      </Badge>
                    </td>
                    <td>{s.country}</td>
                    <td>{Math.round(s.reliabilityScore * 100)}%</td>
                    <td>{s.componentCount}</td>
                    <td>
                      <div className="meter">
                        <div
                          className="meter-fill"
                          style={{
                            width: `${(s.productCount / MAX_PRODUCTS) * 100}%`,
                          }}
                        />
                      </div>
                      <span className="muted small">
                        {s.productCount} of {MAX_PRODUCTS}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
