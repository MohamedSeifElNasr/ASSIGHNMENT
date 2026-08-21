import { Link } from "react-router-dom";
import useFetch from "../hooks/useFetch.js";
import {
  Spinner,
  ErrorState,
  EmptyState,
  PageHeader,
  money,
} from "../components/ui.jsx";

export default function Products() {
  const { data, loading, error, refetch } = useFetch("/products");

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Every product and how many distinct components it contains."
      />
      {loading && <Spinner label="Loading products…" />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data && data.length === 0 && (
        <EmptyState
          title="No products yet"
          hint="Run the seed script to load the supply chain dataset."
        />
      )}
      {data && data.length > 0 && (
        <div className="product-grid">
          {data.map((p) => (
            <Link key={p.id} to={`/products/${p.id}`} className="product-card">
              <div className="product-card-top">
                <span className="product-category">{p.category}</span>
                <span className="product-price">{money(p.price)}</span>
              </div>
              <h3>{p.name}</h3>
              <p className="muted">{p.componentCount} distinct components</p>
              <span className="linkish">View bill of materials →</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
