/**
 * Loads the seed dataset into CognoDB.
 * Idempotent: it clears the graph first, then MERGEs everything.
 * Usage: npm run seed   (from /server, or `npm run seed` at the root)
 */
import { getDriver, closeDriver } from "./db.js";
import data from "./data/seedData.js";

const CONSTRAINTS = [
  "CREATE CONSTRAINT product_id IF NOT EXISTS FOR (n:Product) REQUIRE n.id IS UNIQUE",
  "CREATE CONSTRAINT component_id IF NOT EXISTS FOR (n:Component) REQUIRE n.id IS UNIQUE",
  "CREATE CONSTRAINT supplier_id IF NOT EXISTS FOR (n:Supplier) REQUIRE n.id IS UNIQUE",
  "CREATE CONSTRAINT country_code IF NOT EXISTS FOR (n:Country) REQUIRE n.code IS UNIQUE",
  "CREATE CONSTRAINT factory_id IF NOT EXISTS FOR (n:Factory) REQUIRE n.id IS UNIQUE",
];

async function main() {
  const driver = getDriver();
  try {
    await driver.verifyConnectivity();
    console.log("✓ Connected to CognoDB");
  } catch (err) {
    console.error("✗ Could not connect to the graph database.");
    console.error(
      "  Check COGNODB_URI / COGNODB_USERNAME / COGNODB_PASSWORD in server/.env",
    );
    console.error(`  Details: ${err.message}`);
    process.exit(1);
  }

  const session = driver.session();
  try {
    for (const c of CONSTRAINTS) {
      try {
        await session.run(c);
      } catch {
        /* older servers without IF NOT EXISTS */
      }
    }

    console.log("Clearing existing data…");
    await session.run("MATCH (n) DETACH DELETE n");

    console.log("Creating nodes…");
    await session.run(
      "UNWIND $rows AS r MERGE (n:Country {code: r.code}) SET n.name = r.name, n.riskIndex = r.riskIndex",
      { rows: data.countries },
    );
    await session.run(
      "UNWIND $rows AS r MERGE (n:Supplier {id: r.id}) SET n.name = r.name, n.tier = r.tier, n.reliabilityScore = r.reliabilityScore",
      { rows: data.suppliers },
    );
    await session.run(
      "UNWIND $rows AS r MERGE (n:Factory {id: r.id}) SET n.name = r.name, n.capacity = r.capacity",
      { rows: data.factories },
    );
    await session.run(
      "UNWIND $rows AS r MERGE (n:Component {id: r.id}) SET n.name = r.name, n.partNumber = r.partNumber, n.criticality = r.criticality",
      { rows: data.components },
    );
    await session.run(
      "UNWIND $rows AS r MERGE (n:Product {id: r.id}) SET n.name = r.name, n.category = r.category, n.price = r.price",
      { rows: data.products },
    );

    console.log("Creating relationships…");
    await session.run(
      `UNWIND $rows AS r
       MATCH (p:Product {id: r.productId}), (c:Component {id: r.componentId})
       MERGE (p)-[rel:CONTAINS]->(c) SET rel.quantity = r.quantity`,
      {
        rows: data.contains.map(([productId, componentId, quantity]) => ({
          productId,
          componentId,
          quantity,
        })),
      },
    );
    await session.run(
      `UNWIND $rows AS r
       MATCH (c:Component {id: r.componentId}), (s:Supplier {id: r.supplierId})
       MERGE (c)-[rel:SUPPLIED_BY]->(s)
       SET rel.leadTimeDays = r.leadTimeDays, rel.unitCost = r.unitCost, rel.contractStatus = r.contractStatus`,
      {
        rows: data.suppliedBy.map(
          ([
            componentId,
            supplierId,
            leadTimeDays,
            unitCost,
            contractStatus,
          ]) => ({
            componentId,
            supplierId,
            leadTimeDays,
            unitCost,
            contractStatus,
          }),
        ),
      },
    );
    await session.run(
      `UNWIND $rows AS r
       MATCH (s:Supplier {id: r.supplierId}), (co:Country {code: r.countryCode})
       MERGE (s)-[:BASED_IN]->(co)`,
      {
        rows: data.suppliers.map((s) => ({
          supplierId: s.id,
          countryCode: s.country,
        })),
      },
    );
    await session.run(
      `UNWIND $rows AS r
       MATCH (s:Supplier {id: r.supplierId}), (f:Factory {id: r.factoryId})
       MERGE (s)-[:OPERATES]->(f)`,
      {
        rows: data.factories.map((f) => ({
          supplierId: f.supplier,
          factoryId: f.id,
        })),
      },
    );
    await session.run(
      `UNWIND $rows AS r
       MATCH (f:Factory {id: r.factoryId}), (co:Country {code: r.countryCode})
       MERGE (f)-[:LOCATED_IN]->(co)`,
      {
        rows: data.factories.map((f) => ({
          factoryId: f.id,
          countryCode: f.country,
        })),
      },
    );
    await session.run(
      `UNWIND $rows AS r
       MATCH (a:Component {id: r.from}), (b:Component {id: r.to})
       MERGE (a)-[:SUBSTITUTE_OF]->(b)`,
      { rows: data.substitutes.map(([from, to]) => ({ from, to })) },
    );

    const { records } = await session.run(
      "MATCH (n) RETURN labels(n)[0] AS label, count(n) AS count ORDER BY label",
    );
    console.log("\n✓ Seed complete:");
    for (const r of records)
      console.log(`   ${r.get("label")}: ${r.get("count")}`);
  } finally {
    await session.close();
    await closeDriver();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
