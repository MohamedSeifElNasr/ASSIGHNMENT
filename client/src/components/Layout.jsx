import { NavLink, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../api/client.js";

function HealthDot() {
  const [health, setHealth] = useState(null);
  useEffect(() => {
    let active = true;
    const check = () =>
      api("/health")
        .then((d) => active && setHealth(d.database))
        .catch(() => active && setHealth({ connected: false }));
    check();
    const t = setInterval(check, 30_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  if (!health)
    return (
      <div className="health">
        <span className="dot dot-pending" /> Checking…
      </div>
    );
  return health.connected ? (
    <div className="health">
      <span className="dot dot-ok" /> CognoDB online
    </div>
  ) : (
    <div className="health" title={health.message}>
      <span className="dot dot-bad" /> CognoDB unreachable
    </div>
  );
}

const links = [
  { to: "/", label: "Overview", icon: "◉", end: true },
  { to: "/impact", label: "Impact Analysis", icon: "⚡" },
  { to: "/risk", label: "Risk Report", icon: "🛡" },
  { to: "/products", label: "Products", icon: "▤" },
  { to: "/suppliers", label: "Suppliers", icon: "⛟" },
];

export default function Layout() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">⬡</span>
          <div>
            <div className="brand-name">ChainScope</div>
            <div className="brand-tag">Supply chain risk explorer</div>
          </div>
        </div>
        <nav>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              <span className="nav-icon">{l.icon}</span>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <HealthDot />
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
