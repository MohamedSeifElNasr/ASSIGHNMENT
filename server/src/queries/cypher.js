/**
 * All Cypher used by the application lives here.
 * Every query is parameterized ($param) — user input is NEVER concatenated
 * into Cypher strings.
 */

export const LIST_PRODUCTS = `
  MATCH (p:Product)
  OPTIONAL MATCH (p)-[:CONTAINS]->(c:Component)
  RETURN p {.*} AS product, count(DISTINCT c) AS componentCount
  ORDER BY p.name
`;

export const GET_PRODUCT = `
  MATCH (p:Product {id: $productId})
  OPTIONAL MATCH (p)-[:CONTAINS]->(c:Component)
  RETURN p {.*} AS product, count(DISTINCT c) AS componentCount
`;

/**
 * MULTI-HOP TRAVERSAL (3 relationships):
 * Product -[:CONTAINS]-> Component -[:SUPPLIED_BY]-> Supplier -[:BASED_IN]-> Country
 */
export const GET_PRODUCT_BOM = `
  MATCH (p:Product {id: $productId})-[rel:CONTAINS]->(c:Component)
  OPTIONAL MATCH (c)-[sb:SUPPLIED_BY]->(s:Supplier)-[:BASED_IN]->(co:Country)
  WITH c, rel, s, sb, co
  RETURN c {.*} AS component,
         rel.quantity AS quantity,
         collect(DISTINCT CASE WHEN s IS NULL THEN NULL ELSE {
           id: s.id, name: s.name, tier: s.tier,
           reliabilityScore: s.reliabilityScore,
           country: co.name, countryCode: co.code,
           leadTimeDays: sb.leadTimeDays,
           unitCost: sb.unitCost,
           contractStatus: sb.contractStatus
         } END) AS suppliers
  ORDER BY CASE c.criticality WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, c.name
`;

export const GET_COMPONENT_ALTERNATIVES = `
  MATCH (c:Component {id: $componentId})
  OPTIONAL MATCH (c)-[:SUBSTITUTE_OF]-(alt:Component)-[sb:SUPPLIED_BY]->(s:Supplier)-[:BASED_IN]->(co:Country)
  RETURN c {.*} AS component,
         collect(DISTINCT CASE WHEN alt IS NULL THEN NULL ELSE {
           id: alt.id, name: alt.name, criticality: alt.criticality,
           supplierId: s.id, supplierName: s.name,
           country: co.name, countryCode: co.code,
           leadTimeDays: sb.leadTimeDays, unitCost: sb.unitCost
         } END) AS alternatives
`;

export const LIST_SUPPLIERS = `
  MATCH (s:Supplier)-[:BASED_IN]->(co:Country)
  OPTIONAL MATCH (s)<-[:SUPPLIED_BY]-(c:Component)<-[:CONTAINS]-(p:Product)
  RETURN s {.*} AS supplier,
         co.name AS country, co.code AS countryCode,
         count(DISTINCT c) AS componentCount,
         count(DISTINCT p) AS productCount
  ORDER BY productCount DESC, s.name
`;

export const GET_SUPPLIER = `
  MATCH (s:Supplier {id: $supplierId})-[:BASED_IN]->(co:Country)
  OPTIONAL MATCH (s)-[:OPERATES]->(f:Factory)-[:LOCATED_IN]->(fc:Country)
  WITH s, co, collect(DISTINCT f {.*, locatedIn: fc.name}) AS factories
  OPTIONAL MATCH (s)<-[sb:SUPPLIED_BY]-(c:Component)
  RETURN s {.*} AS supplier,
         co {.*} AS country,
         factories,
         collect(DISTINCT c {.*, leadTimeDays: sb.leadTimeDays,
                             unitCost: sb.unitCost,
                             contractStatus: sb.contractStatus}) AS components
`;

/** Direct impact of losing a supplier — 3-hop traversal. */
export const SUPPLIER_IMPACT_DIRECT = `
  MATCH (s:Supplier {id: $supplierId})<-[:SUPPLIED_BY]-(c:Component)<-[:CONTAINS]-(p:Product)
  WITH p, collect(DISTINCT c {.*}) AS affectedComponents
  RETURN p {.*} AS product,
         affectedComponents,
         size(affectedComponents) AS affectedComponentCount
  ORDER BY size(affectedComponents) DESC, p.name
`;

/**
 * GRAPH-SPECIFIC / RELATIONALLY AWKWARD QUERY.
 * Cascades the disruption through SUBSTITUTE_OF edges: any certified
 * substitute of an affected part inherits the risk (demand would shift onto
 * its supply chain). In SQL this needs recursive CTEs plus several joins;
 * in Cypher it is a single traversal mixing relationship types.
 */
export const SUPPLIER_IMPACT_CASCADE = `
  MATCH (s:Supplier {id: $supplierId})<-[:SUPPLIED_BY]-(c:Component)
  WITH collect(DISTINCT c) AS disrupted
  OPTIONAL MATCH (d:Component)-[:SUBSTITUTE_OF]-(alt:Component)
  WHERE d IN disrupted
  WITH disrupted, collect(DISTINCT alt) AS alternatives
  UNWIND (disrupted + [a IN alternatives WHERE NOT (a IN disrupted)]) AS comp
  MATCH (comp)<-[:CONTAINS]-(p:Product)
  WITH p, collect(DISTINCT comp.name) AS viaComponents
  RETURN p {.*} AS product,
         viaComponents,
         size(viaComponents) AS affectedComponentCount
  ORDER BY size(viaComponents) DESC, p.name
`;

export const LIST_COUNTRIES = `
  MATCH (co:Country)
  OPTIONAL MATCH (co)<-[:BASED_IN]-(s:Supplier)
  RETURN co {.*} AS country, count(DISTINCT s) AS supplierCount
  ORDER BY co.name
`;

export const GET_COUNTRY = `
  MATCH (co:Country {code: $countryCode})
  RETURN co {.*} AS country
`;

export const COUNTRY_SUPPLIERS = `
  MATCH (co:Country {code: $countryCode})<-[:BASED_IN]-(s:Supplier)
  OPTIONAL MATCH (s)<-[:SUPPLIED_BY]-(c:Component)
  RETURN s {.*} AS supplier, collect(DISTINCT c.name) AS componentsSupplied
  ORDER BY s.name
`;

/** 4-hop traversal: Country <-[:BASED_IN]- Supplier <-[:SUPPLIED_BY]- Component <-[:CONTAINS]- Product. */
export const COUNTRY_IMPACT = `
  MATCH (co:Country {code: $countryCode})<-[:BASED_IN]-(s:Supplier)<-[:SUPPLIED_BY]-(c:Component)<-[:CONTAINS]-(p:Product)
  WITH co, p,
       collect(DISTINCT c.name) AS components,
       collect(DISTINCT s.name) AS suppliers
  RETURN p {.*} AS product,
         components,
         suppliers,
         size(components) AS affectedComponentCount
  ORDER BY size(components) DESC, p.name
`;

/** Risk report: components with exactly ONE source, and every product relying on them. */
export const SINGLE_SOURCE_COMPONENTS = `
  MATCH (c:Component)<-[:CONTAINS]-(p:Product)
  WITH c, collect(DISTINCT p {.*}) AS usedIn
  MATCH (c)-[:SUPPLIED_BY]->(s:Supplier)
  WITH c, usedIn, count(s) AS supplierCount, collect(DISTINCT s.name) AS suppliers
  WHERE supplierCount = 1
  RETURN c {.*} AS component, suppliers, usedIn, supplierCount
  ORDER BY CASE c.criticality WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, c.name
`;

export const GET_STATS = `
  MATCH (p:Product)
  WITH count(p) AS products
  MATCH (c:Component)
  WITH products, count(c) AS components
  MATCH (s:Supplier)
  WITH products, components, count(s) AS suppliers
  MATCH (co:Country)
  WITH products, components, suppliers, count(co) AS countries
  MATCH ()-[r:CONTAINS]->()
  WITH products, components, suppliers, countries, count(r) AS containsLinks
  MATCH ()-[r2:SUPPLIED_BY]->()
  RETURN products, components, suppliers, countries,
         containsLinks, count(r2) AS supplyLinks
`;

export const GRAPH_NODES = `
  MATCH (n)
  RETURN labels(n)[0] AS label, coalesce(n.id, n.code) AS id, properties(n) AS props
`;

export const GRAPH_LINKS = `
  MATCH (a)-[r]->(b)
  RETURN type(r) AS type, coalesce(a.id, a.code) AS source, coalesce(b.id, b.code) AS target
`;
