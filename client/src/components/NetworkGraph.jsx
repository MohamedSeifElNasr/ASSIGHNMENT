import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

const META = {
  Product: { color: "#6366f1", r: 14, label: true },
  Supplier: { color: "#f59e0b", r: 11, label: true },
  Country: { color: "#ef4444", r: 10, label: true },
  Component: { color: "#0ea5e9", r: 7, label: false },
  Factory: { color: "#10b981", r: 5, label: false },
};

/**
 * Dependency-free force-directed layout:
 * pairwise repulsion + spring forces along edges + gravity to center,
 * integrated with damping until the layout cools. ~50 nodes → trivial cost.
 */
export default function NetworkGraph({ nodes, links, height = 540 }) {
  const navigate = useNavigate();
  const width = 920;

  // Use refs to hold simulation state so the RAF loop can always read the latest values.
  const posRef = useRef(new Map());
  const alphaRef = useRef(1);
  const linksRef = useRef(links);
  const nodesRef = useRef(nodes);

  const mainRafRef = useRef(null);
  const dragRafRef = useRef(null);
  const dragRef = useRef(null);

  const [, setTick] = useState(0);
  const [hoverId, setHoverId] = useState(null);

  // Keep refs in sync with props so the RAF loop doesn't use stale closures.
  useEffect(() => {
    linksRef.current = links;
  }, [links]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  const adjacency = useMemo(() => {
    const m = new Map();
    links.forEach((l) => {
      if (!m.has(l.source)) m.set(l.source, new Set());
      if (!m.has(l.target)) m.set(l.target, new Set());
      m.get(l.source).add(l.target);
      m.get(l.target).add(l.source);
    });
    return m;
  }, [links]);

  // Main simulation loop
  useEffect(() => {
    if (!nodes?.length) return;

    const p = new Map();
    nodes.forEach((n, i) => {
      const angle = (i / nodes.length) * Math.PI * 2;
      const rad = 190 + (i % 4) * 28;
      p.set(n.id, {
        x: Math.cos(angle) * rad,
        y: Math.sin(angle) * rad,
        vx: 0,
        vy: 0,
      });
    });
    posRef.current = p;
    alphaRef.current = 1;

    const step = () => {
      const alpha = alphaRef.current;
      const currentLinks = linksRef.current;
      const entries = [...p.values()];

      // Pairwise repulsion
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const a = entries[i];
          const b = entries[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const d2 = dx * dx + dy * dy || 1;
          const d = Math.sqrt(d2);
          const f = (300 * alpha) / d2;
          dx /= d;
          dy /= d;
          a.vx -= dx * f;
          a.vy -= dy * f;
          b.vx += dx * f;
          b.vy += dy * f;
        }
      }

      // Spring forces along edges
      for (const l of currentLinks) {
        const a = p.get(l.source);
        const b = p.get(l.target);
        if (!a || !b) continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const k = ((d - 95) / d) * 0.05 * alpha;
        a.vx += dx * k;
        a.vy += dy * k;
        b.vx -= dx * k;
        b.vy -= dy * k;
      }

      // Gravity + velocity integration
      for (const n of entries) {
        if (dragRef.current?.node === n) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx += -n.x * 0.012 * alpha;
        n.vy += -n.y * 0.012 * alpha;
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x += n.vx;
        n.y += n.vy;
      }

      alphaRef.current *= 0.992;
      setTick((t) => t + 1);

      if (alphaRef.current > 0.03 || dragRef.current) {
        mainRafRef.current = requestAnimationFrame(step);
      } else {
        mainRafRef.current = null;
      }
    };

    mainRafRef.current = requestAnimationFrame(step);

    return () => {
      if (mainRafRef.current) cancelAnimationFrame(mainRafRef.current);
    };
  }, [nodes]);

  // Drag loop — properly recursive and separately tracked
  useEffect(() => {
    const dragLoop = () => {
      setTick((t) => t + 1);
      if (dragRef.current) {
        dragRafRef.current = requestAnimationFrame(dragLoop);
      } else {
        dragRafRef.current = null;
      }
    };

    // Start the drag loop if we're dragging and it's not already running
    if (dragRef.current && !dragRafRef.current) {
      dragRafRef.current = requestAnimationFrame(dragLoop);
    }

    return () => {
      if (dragRafRef.current) cancelAnimationFrame(dragRafRef.current);
    };
  }, []);

  const toLocal = (e) => {
    const rect = e.currentTarget.closest("svg").getBoundingClientRect();
    const scale = width / rect.width;
    return {
      x: (e.clientX - rect.left) * scale - width / 2,
      y: (e.clientY - rect.top) * scale - (height / 2) * (width / rect.width),
    };
  };

  const onNodePointerDown = (e, id) => {
    e.preventDefault();
    const node = posRef.current.get(id);
    if (!node) return;

    dragRef.current = { node, moved: false };
    alphaRef.current = Math.max(alphaRef.current, 0.25);

    // Start the drag loop if not already running
    if (!dragRafRef.current) {
      const dragLoop = () => {
        setTick((t) => t + 1);
        if (dragRef.current) {
          dragRafRef.current = requestAnimationFrame(dragLoop);
        } else {
          dragRafRef.current = null;
        }
      };
      dragRafRef.current = requestAnimationFrame(dragLoop);
    }
  };

  const highlight = hoverId
    ? new Set([hoverId, ...(adjacency.get(hoverId) ?? [])])
    : null;

  const clickNode = (n) => {
    if (n.label === "Product") navigate(`/products/${n.id}`);
    else if (n.label === "Supplier") navigate(`/suppliers/${n.id}`);
  };

  if (!nodes?.length) return null;

  return (
    <div className="netgraph-wrap">
      <svg
        className="netgraph"
        viewBox={`0 0 ${width} ${height}`}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const { x, y } = toLocal(e);
          dragRef.current.node.x = x;
          dragRef.current.node.y = y;
          dragRef.current.moved = true;
        }}
        onPointerUp={() => {
          dragRef.current = null;
          if (dragRafRef.current) {
            cancelAnimationFrame(dragRafRef.current);
            dragRafRef.current = null;
          }
        }}
        onPointerLeave={() => {
          dragRef.current = null;
          if (dragRafRef.current) {
            cancelAnimationFrame(dragRafRef.current);
            dragRafRef.current = null;
          }
        }}
      >
        <g transform={`translate(${width / 2}, ${height / 2})`}>
          {links.map((l, i) => {
            const a = posRef.current.get(l.source);
            const b = posRef.current.get(l.target);
            if (!a || !b) return null;
            const dim =
              highlight &&
              !(highlight.has(l.source) && highlight.has(l.target));
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`edge${l.type === "SUBSTITUTE_OF" ? " edge-dashed" : ""}${dim ? " dim" : ""}`}
              />
            );
          })}
          {nodes.map((n) => {
            const pt = posRef.current.get(n.id);
            if (!pt) return null;
            const meta = META[n.label] ?? META.Component;
            const dim = highlight && !highlight.has(n.id);
            const showLabel = meta.label || hoverId === n.id;
            return (
              <g
                key={n.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                className={`node${n.label === "Product" || n.label === "Supplier" ? " clickable" : ""}${dim ? " dim" : ""}`}
                onPointerDown={(e) => onNodePointerDown(e, n.id)}
                onClick={() => !dragRef.current?.moved && clickNode(n)}
                onMouseEnter={() => setHoverId(n.id)}
                onMouseLeave={() => setHoverId(null)}
              >
                <circle r={meta.r} fill={meta.color} />
                {showLabel && (
                  <text
                    y={meta.r + 13}
                    textAnchor="middle"
                    className="node-label"
                  >
                    {n.props.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="legend">
        {Object.entries(META).map(([label, m]) => (
          <span key={label} className="legend-item">
            <span className="legend-dot" style={{ background: m.color }} />{" "}
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
