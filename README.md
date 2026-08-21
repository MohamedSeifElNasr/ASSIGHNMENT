# ChainScope — Supply Chain Risk Explorer

ChainScope answers a question that costs real money when answered too slowly:
**"If a supplier — or an entire country's supply base — goes offline, which of our
products are affected, through which components, and how does the risk cascade
through substitute parts?"**

Built for the **Wexa AI CognoDB take-home assignment**: a React + Node.js web
application backed by a graph database on CognoDB (openCypher over Bolt, using the
official Neo4j JavaScript driver).

---

## Use case description

A consumer-electronics company sells 6 products built from 16 components sourced
from 10 suppliers in 9 countries. Procurement and operations need to:

1. **See the full bill of materials** for any product, including who supplies each
   part, from where, at what lead time and cost.
2. **Run disruption scenarios** — "TSM Foundry is down for 8 weeks" or "a regional
   crisis blocks all Taiwan-based suppliers" — and instantly see every affected
   product.
3. **Find structural risk** — single-sourced components and supplier concentration.
4. **Explore substitution** — which certified substitute parts exist, and who makes them.

The central user journey is the **Impact Analysis** page: pick a disruption, and the
app traverses the supply graph to show direct impact plus the cascade through
substitute components.

## Why a graph database?

The questions above are questions _about connections_, not about rows:

- **Impact analysis is multi-hop traversal.** "Which products are affected by a
  supplier failure?" means walking `Supplier ← SUPPLIED_BY ← Component ← CONTAINS ← Product`
  — and for country-level disruption, one more hop through `BASED_IN`. In Cypher this
  is a single pattern; in SQL it is 3–4 joins _per hop_, and adding another hop
  (factories, substitutes, sub-components) means rewriting the query.
- **The cascade query is relationally awkward.** Propagating a disruption through
  `SUBSTITUTE_OF` edges mixes relationship types and directions in one traversal.
  Relationally this requires recursive CTEs or iterative self-joins over junction
  tables — harder to write, harder to optimize, and its cost grows with depth. In
  Cypher the cost grows with the _part of the graph actually traversed_, and the
  query reads like the question.
- **The model evolves like a graph.** Real supply chains gain tiers, logistics legs,
  contracts, and sub-assemblies constantly. A property graph absorbs new node labels
  and relationship types without schema migrations across N junction tables.
- **Index-free adjacency.** Each node physically points to its neighbors, so deep
  traversals stay fast regardless of dataset size — exactly the access pattern of a
  risk-propagation engine.

Storing this data in tables would work for _recording_ it — but every interesting
question this app answers is a traversal, which is precisely what graphs are for.

## Data model

```
(Product)-[:CONTAINS {quantity}]->(Component)
(Component)-[:SUPPLIED_BY {leadTimeDays, unitCost, contractStatus}]->(Supplier)
(Supplier)-[:BASED_IN]->(Country {riskIndex})
(Supplier)-[:OPERATES]->(Factory {capacity})
(Factory)-[:LOCATED_IN]->(Country)
(Component)-[:SUBSTITUTE_OF]->(Component)   ← matched undirected
```

```mermaid
graph LR
  P[Product] -->|CONTAINS qty| C[Component]
  C -->|SUPPLIED_BY lead/cost/contract| S[Supplier]
  S -->|BASED_IN| CO[Country]
  S -->|OPERATES| F[Factory]
  F -->|LOCATED_IN| CO
  C -.->|SUBSTITUTE_OF| C2[Component]
```

Properties live where they belong: `quantity` on `CONTAINS` (a fact about the
product–part pairing), `leadTimeDays/unitCost/contractStatus` on `SUPPLIED_BY`
(a fact about a specific sourcing deal), `riskIndex` on `Country`.

## Tech stack

| Layer     | Choice                         | Why                                                     |
| --------- | ------------------------------ | ------------------------------------------------------- |
| Database  | CognoDB (openCypher, Bolt 5.x) | assignment requirement                                  |
| Driver    | official `neo4j-driver` (JS)   | requirement; connection pooling, parameterization       |
| API       | Node.js + Express              | thin, explicit layer between UI and graph               |
| UI        | React (Vite) + react-router    | fast to build, component states for loading/empty/error |
| Graph viz | hand-rolled SVG force layout   | zero dependencies, fully explainable                    |
| Styling   | plain CSS design system        | deliberate, no framework lock-in                        |

In production the Express server also serves the built React app, so the whole
product deploys as **one service** (simpler hosting on free tiers).

## Setup

### 1. Create the CognoDB instance

1. Sign up at CognoDB Cloud and create a free `c0` instance.
2. Note the connection URI: `bolt+s://<instance-id>.databases.cognodb.cloud`
3. The generated user is `cognodb`; copy the generated password somewhere safe.

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
# then edit:
# COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
# COGNODB_USERNAME=cognodb
# COGNODB_PASSWORD=<generated password>
```

`.env` is git-ignored. Never commit credentials.

### 3. Install & seed

```bash
npm run install:all   # installs root, server and client deps
npm run seed          # loads the supply-chain dataset into CognoDB
```

### 4. Run

```bash
npm run dev           # API on :4000 + React dev server on :5173 (proxied)
```

Open http://localhost:5173.

### Production build

```bash
npm run build         # builds client into client/dist
npm start             # Express serves API + built UI on one port
```

## Main Cypher queries

All queries live in `server/src/queries/cypher.js` and are **fully parameterized**
(`$param` placeholders — user input is never concatenated into Cypher).

### 1. Bill of materials — multi-hop traversal

`GET /api/products/:id/bom`

```cypher
MATCH (p:Product {id: $productId})-[rel:CONTAINS]->(c:Component)
OPTIONAL MATCH (c)-[sb:SUPPLIED_BY]->(s:Supplier)-[:BASED_IN]->(co:Country)
WITH c, rel, s, sb, co
RETURN c {.*} AS component, rel.quantity AS quantity,
       collect(DISTINCT CASE WHEN s IS NULL THEN NULL ELSE { … } END) AS suppliers
ORDER BY CASE c.criticality WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, c.name
```

Traverses **three relationships** per row and groups all sourcing options per
component with `collect`.

### 2. Direct supplier impact — 3-hop reverse traversal

`GET /api/risk/impact/supplier/:supplierId`

```cypher
MATCH (s:Supplier {id: $supplierId})<-[:SUPPLIED_BY]-(c:Component)<-[:CONTAINS]-(p:Product)
WITH p, collect(DISTINCT c {.*}) AS affectedComponents
RETURN p {.*} AS product, affectedComponents, size(affectedComponents) AS affectedComponentCount
ORDER BY size(affectedComponents) DESC, p.name
```

### 3. Country-level impact — 4-hop traversal

`GET /api/risk/impact/country/:countryCode`

```cypher
MATCH (co:Country {code: $countryCode})<-[:BASED_IN]-(s:Supplier)<-[:SUPPLIED_BY]-(c:Component)<-[:CONTAINS]-(p:Product)
WITH co, p, collect(DISTINCT c.name) AS components, collect(DISTINCT s.name) AS suppliers
RETURN p {.*} AS product, components, suppliers, size(components) AS affectedComponentCount
ORDER BY size(components) DESC, p.name
```

### 4. Cascade through substitutes — the graph-specific query ⭐

```cypher
MATCH (s:Supplier {id: $supplierId})<-[:SUPPLIED_BY]-(c:Component)
WITH collect(DISTINCT c) AS disrupted
OPTIONAL MATCH (d:Component)-[:SUBSTITUTE_OF]-(alt:Component)
WHERE d IN disrupted
WITH disrupted, collect(DISTINCT alt) AS alternatives
UNWIND (disrupted + [a IN alternatives WHERE NOT (a IN disrupted)]) AS comp
MATCH (comp)<-[:CONTAINS]-(p:Product)
WITH p, collect(DISTINCT comp.name) AS viaComponents
RETURN p {.*} AS product, viaComponents, size(viaComponents) AS affectedComponentCount
ORDER BY size(viaComponents) DESC, p.name
```

This mixes relationship types (`SUPPLIED_BY`, `SUBSTITUTE_OF`, `CONTAINS`) and
directions in one traversal to answer: _"which additional products are exposed once
demand shifts onto substitute parts?"_ In SQL this needs recursive CTEs plus several
junction-table joins, and every new hop rewrites the query. Try it: disrupt **TSM
Foundry** — direct impact is 5 of 6 products, and the cascade reaches the sixth.

### 5. Single-source risk report

`GET /api/risk/single-source`

```cypher
MATCH (c:Component)<-[:CONTAINS]-(p:Product)
WITH c, collect(DISTINCT p {.*}) AS usedIn
MATCH (c)-[:SUPPLIED_BY]->(s:Supplier)
WITH c, usedIn, count(s) AS supplierCount, collect(DISTINCT s.name) AS suppliers
WHERE supplierCount = 1
RETURN c {.*} AS component, suppliers, usedIn, supplierCount
ORDER BY CASE c.criticality WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, c.name
```

## Architecture notes

- **Layering:** routes → `runQuery(cypher, params)` → single shared driver. All
  Cypher in one file so queries are reviewable in isolation.
- **Error handling:** driver errors are translated into a `DatabaseError` and mapped
  to a clean `503` with a human-readable message; the UI shows an error state with a
  retry button instead of crashing. A sidebar indicator polls `/api/health`
  (`verifyConnectivity()`).
- **Serialization:** `disableLosslessIntegers: true` + map projections (`n {.*}`)
  keep JSON clean.
- **Performance on the c0 tier:** every page is 1–3 small queries; the network view
  fetches a single snapshot of the whole (small) graph.

## Deployment

**Hosted demo URL:** `https://assighnmentclient-production.up.railway.app`

## Screenshots

### Dashboard — dependency network & risk signals

![Dashboard showing supply network graph, stats and top risk signals](docs/screenshots/dashboard.png)

### Impact analysis — supplier disruption + cascade

![Impact analysis showing direct and cascade impact of disrupting a supplier](docs/screenshots/impact.png)

### Product bill of materials (multi-hop traversal)

![Product detail page showing components, suppliers, countries and contract status](docs/screenshots/product.png)

### Risk report — single-sourced components

![Risk report listing single-sourced components and supplier concentration](docs/screenshots/risk.png)
