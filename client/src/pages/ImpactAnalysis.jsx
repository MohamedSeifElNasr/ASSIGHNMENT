import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import { api } from "../api/client.js";
import { Spinner, ErrorState, PageHeader, Badge } from "../components/ui.jsx";

function TraversalStrip({ steps }) {
  return (
    <div className="traversal">
      {steps.map((s, i) => (
        <span key={i} className="traversal-step">
          {i > 0 && <span className="traversal-arrow">←</span>}
          <code>{s}</code>
        </span>
      ))}
    </div>
  );
}

export default function ImpactAnalysis() {
  const [params] = useSearchParams();
  const options = useFetch("/risk/options");

  const initialSupplier = params.get("supplier");
  const [mode, setMode] = useState(initialSupplier ? "supplier" : "country");
  const [supplierId, setSupplierId] = useState(initialSupplier ?? "");
  const [countryCode, setCountryCode] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Track the latest state for the `run` function without stale closures.
  const stateRef = useRef({ mode, supplierId, countryCode });
  useEffect(() => {
    stateRef.current = { mode, supplierId, countryCode };
  }, [mode, supplierId, countryCode]);

  // AbortController ref for cleaning up in-flight requests on unmount/re-run.
  const abortRef = useRef(null);

  const run = useCallback(
    async (modeOverride, supplierOverride, countryOverride) => {
      // Resolve arguments: explicit override > latest state from ref.
      const {
        mode: currentMode,
        supplierId: currentSupplier,
        countryCode: currentCountry,
      } = stateRef.current;

      const m = modeOverride ?? currentMode;
      const sId = supplierOverride ?? currentSupplier;
      const cCode = countryOverride ?? currentCountry;

      const target = m === "supplier" ? sId : cCode;
      if (!target) {
        setError("Pick what to disrupt first.");
        return;
      }

      // Abort any previous in-flight analysis.
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      setResult(null);

      try {
        const path =
          m === "supplier"
            ? `/risk/impact/supplier/${encodeURIComponent(sId)}`
            : `/risk/impact/country/${encodeURIComponent(cCode)}`;

        const data = await api(path);
        if (controller.signal.aborted) return; // stale response, drop it
        setResult({ mode: m, data });
      } catch (e) {
        if (controller.signal.aborted || e.name === "AbortError") return;
        setError(e.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [],
  );

  // Auto-run when arriving via "?supplier=S1" (deep link from supplier page).
  // Depend on the actual param string so it only fires when the URL changes.
  const supplierParam = params.get("supplier");
  useEffect(() => {
    if (supplierParam) {
      run("supplier", supplierParam, "");
    }
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [supplierParam, run]);

  const directIds = useMemo(
    () =>
      new Set(
        result?.mode === "supplier"
          ? result.data.directImpact.map((d) => d.product.id)
          : [],
      ),
    [result],
  );

  return (
    <>
      <PageHeader
        title="Impact analysis"
        subtitle="Pick a disruption, and ChainScope traverses the graph to find every product affected — and how risk cascades through substitute parts."
      />

      <div className="card">
        <div className="form-row">
          <div className="field">
            <label>Disrupt a…</label>
            <div className="segmented">
              <button
                className={mode === "supplier" ? "seg active" : "seg"}
                onClick={() => setMode("supplier")}
                type="button"
              >
                Supplier
              </button>
              <button
                className={mode === "country" ? "seg active" : "seg"}
                onClick={() => setMode("country")}
                type="button"
              >
                Country
              </button>
            </div>
          </div>

          {mode === "supplier" ? (
            <div className="field grow">
              <label>Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <option value="">Select a supplier…</option>
                {(options.data?.suppliers ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.country} ({s.productCount} products)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="field grow">
              <label>Country</label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
              >
                <option value="">Select a country…</option>
                {(options.data?.countries ?? []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {/* FIXED: c is already the country object — use c.name, not c.country.name */}
                    {c.name} — {c.supplierCount} supplier
                    {c.supplierCount > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            className="btn btn-danger"
            onClick={() => run()}
            disabled={options.loading || loading}
            type="button"
          >
            ⚡ Run analysis
          </button>
        </div>
        {options.error && (
          <ErrorState message={options.error} onRetry={options.refetch} />
        )}
      </div>

      {loading && <Spinner label="Traversing the supply graph…" />}
      {error && !loading && <ErrorState message={error} />}

      {result?.mode === "supplier" && !loading && (
        <>
          <div className="card">
            <div className="card-head">
              <h2>Direct impact — {result.data.name}</h2>
              <Badge tone="neutral">{result.data.country.name}</Badge>
            </div>
            <TraversalStrip
              steps={[
                "Supplier",
                "SUPPLIED_BY",
                "Component",
                "CONTAINS",
                "Product",
              ]}
            />
            {result.data.directImpact.length === 0 ? (
              <p className="muted">
                This supplier's parts aren't used in any product. No direct
                impact.
              </p>
            ) : (
              <div className="impact-grid">
                {result.data.directImpact.map(
                  ({ product, affectedComponents, affectedComponentCount }) => (
                    <Link
                      to={`/products/${product.id}`}
                      key={product.id}
                      className="impact-card direct"
                    >
                      <div className="impact-head">
                        <strong>{product.name}</strong>
                        <Badge tone="danger">
                          {affectedComponentCount} part
                          {affectedComponentCount > 1 ? "s" : ""}
                        </Badge>
                      </div>
                      <p className="muted small">
                        Loses:{" "}
                        {affectedComponents.map((c) => c.name).join(", ")}
                      </p>
                    </Link>
                  ),
                )}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Cascade through substitutes</h2>
              <span className="muted">
                + SUBSTITUTE_OF hop — the query that's painful in SQL
              </span>
            </div>
            <TraversalStrip
              steps={[
                "Supplier",
                "SUPPLIED_BY",
                "Component",
                "SUBSTITUTE_OF",
                "Component′",
                "CONTAINS",
                "Product",
              ]}
            />
            <p className="muted small">
              If demand shifts onto certified substitutes of the disrupted
              parts, the products built with those substitutes face capacity
              contention too.
            </p>
            <div className="impact-grid">
              {result.data.cascadeImpact.map(({ product, viaComponents }) => {
                const cascadeOnly = !directIds.has(product.id);
                return (
                  <Link
                    to={`/products/${product.id}`}
                    key={product.id}
                    className={`impact-card ${cascadeOnly ? "cascade" : "direct"}`}
                  >
                    <div className="impact-head">
                      <strong>{product.name}</strong>
                      <Badge tone={cascadeOnly ? "warning" : "danger"}>
                        {cascadeOnly ? "cascade only" : "direct + cascade"}
                      </Badge>
                    </div>
                    <p className="muted small">
                      At risk via: {viaComponents.join(", ")}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      {result?.mode === "country" && !loading && (
        <>
          <div className="card">
            <div className="card-head">
              <h2>{result.data.country.name} — supply base at risk</h2>
              <Badge tone="danger">
                risk index {result.data.country.riskIndex}
              </Badge>
            </div>
            <TraversalStrip
              steps={[
                "Country",
                "BASED_IN",
                "Supplier",
                "SUPPLIED_BY",
                "Component",
                "CONTAINS",
                "Product",
              ]}
            />
            <p className="muted small">
              Suppliers based here:{" "}
              {result.data.suppliers
                .map(
                  (s) =>
                    `${s.supplier.name} (${s.componentsSupplied.join(", ") || "—"})`,
                )
                .join(" · ")}
            </p>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Products affected</h2>
            </div>
            {result.data.impact.length === 0 ? (
              <p className="muted">
                No products depend on suppliers in this country.
              </p>
            ) : (
              <div className="impact-grid">
                {result.data.impact.map(
                  ({ product, components, suppliers }) => (
                    <Link
                      to={`/products/${product.id}`}
                      key={product.id}
                      className="impact-card direct"
                    >
                      <div className="impact-head">
                        <strong>{product.name}</strong>
                        <Badge tone="danger">
                          {components.length} part
                          {components.length > 1 ? "s" : ""}
                        </Badge>
                      </div>
                      <p className="muted small">
                        Parts: {components.join(", ")}
                      </p>
                      <p className="muted small">Via: {suppliers.join(", ")}</p>
                    </Link>
                  ),
                )}
              </div>
            )}
          </div>
        </>
      )}

      {!result && !loading && !error && (
        <div className="card">
          <div className="state-box">
            <div className="state-icon">⚡</div>
            <h3>Try a scenario</h3>
            <p>
              Suggestion: disrupt{" "}
              <button
                className="linkish"
                type="button"
                onClick={() => {
                  setMode("supplier");
                  setSupplierId("S1");
                  run("supplier", "S1");
                }}
              >
                TSM Foundry (Taiwan)
              </button>{" "}
              — the single source of the A7 Neural Processor — and watch the
              cascade pull the entire product line into the blast radius.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
