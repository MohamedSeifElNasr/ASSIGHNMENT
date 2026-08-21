import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import { api } from "../api/client.js";
import {
  Spinner,
  ErrorState,
  PageHeader,
  Badge,
  criticalityTone,
  money,
} from "../components/ui.jsx";

const contractTone = {
  active: "success",
  negotiating: "warning",
  expiring: "danger",
};

function AlternativesPanel({ componentId }) {
  const [state, setState] = useState({
    loading: true,
    error: null,
    alternatives: null,
  });

  useState(() => {
    api(`/components/${componentId}/alternatives`)
      .then((d) =>
        setState({ loading: false, error: null, alternatives: d.alternatives }),
      )
      .catch((e) =>
        setState({ loading: false, error: e.message, alternatives: null }),
      );
  });

  if (state.loading)
    return <div className="panel muted small">Looking up substitutes…</div>;
  if (state.error)
    return <div className="panel panel-danger small">{state.error}</div>;
  if (!state.alternatives?.length)
    return (
      <div className="panel small">
        No certified substitute exists for this part — a true single point of
        failure.
      </div>
    );
  return (
    <div className="panel">
      <strong>Certified substitutes:</strong>
      <ul className="alt-list">
        {state.alternatives.map((a) => (
          <li key={a.id}>
            {a.name} — supplied by{" "}
            <Link to={`/suppliers/${a.supplierId}`}>{a.supplierName}</Link> (
            {a.country}) · lead {a.leadTimeDays}d · {money(a.unitCost)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const product = useFetch(`/products/${id}`);
  const bom = useFetch(`/products/${id}/bom`);
  const [openAlts, setOpenAlts] = useState({});

  if (product.loading || bom.loading)
    return <Spinner label="Traversing the bill of materials…" />;
  if (product.error)
    return <ErrorState message={product.error} onRetry={product.refetch} />;
  if (bom.error)
    return <ErrorState message={bom.error} onRetry={bom.refetch} />;
  if (!bom.data?.length)
    return (
      <ErrorState
        message="This product has no components in the graph."
        onRetry={bom.refetch}
      />
    );

  const p = product.data;

  return (
    <>
      <PageHeader
        title={p.name}
        subtitle={`${p.category} · ${money(p.price)} · ${p.componentCount} distinct components`}
      >
        <Link to="/products" className="btn btn-ghost">
          ← All products
        </Link>
      </PageHeader>

      <div className="card">
        <div className="card-head">
          <h2>Bill of materials</h2>
          <span className="muted">
            Product → CONTAINS → Component → SUPPLIED_BY → Supplier → BASED_IN →
            Country
          </span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Component</th>
                <th>Criticality</th>
                <th>Qty</th>
                <th>Sourcing</th>
                <th>Suppliers</th>
              </tr>
            </thead>
            <tbody>
              {bom.data.map((row) => {
                const single = row.suppliers.length === 1;
                return (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.name}</strong>
                      <div className="muted small mono">{row.partNumber}</div>
                    </td>
                    <td>
                      <Badge tone={criticalityTone(row.criticality)}>
                        {row.criticality}
                      </Badge>
                    </td>
                    <td>×{row.quantity}</td>
                    <td>
                      {single ? (
                        <Badge tone="danger">single source</Badge>
                      ) : (
                        <Badge tone="success">
                          {row.suppliers.length} sources
                        </Badge>
                      )}
                      <button
                        className="linkish small block"
                        onClick={() =>
                          setOpenAlts((o) => ({ ...o, [row.id]: !o[row.id] }))
                        }
                      >
                        {openAlts[row.id]
                          ? "Hide substitutes"
                          : "Check substitutes"}
                      </button>
                    </td>
                    <td>
                      <div className="supplier-stack">
                        {row.suppliers.map((s) => (
                          <div key={s.id} className="supplier-row">
                            <Link to={`/suppliers/${s.id}`}>{s.name}</Link>
                            <span className="muted small">
                              ({s.countryCode}) · lead {s.leadTimeDays}d ·{" "}
                              {money(s.unitCost)}
                            </span>
                            <Badge
                              tone={contractTone[s.contractStatus] ?? "neutral"}
                            >
                              {s.contractStatus}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {Object.entries(openAlts).filter(([, open]) => open).length > 0 && (
        <div className="card">
          <div className="card-head">
            <h2>Substitute sourcing</h2>
          </div>
          {Object.entries(openAlts)
            .filter(([, open]) => open)
            .map(([cid]) => (
              <div key={cid} className="alt-block">
                <h4>{bom.data.find((b) => b.id === cid)?.name}</h4>
                <AlternativesPanel componentId={cid} />
              </div>
            ))}
        </div>
      )}
    </>
  );
}
