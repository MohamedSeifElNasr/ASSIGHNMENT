import { Router } from "express";
import { runQuery } from "../db.js";
import { asyncHandler } from "../utils.js";
import {
  LIST_SUPPLIERS,
  LIST_COUNTRIES,
  GET_COUNTRY,
  COUNTRY_SUPPLIERS,
  COUNTRY_IMPACT,
  SINGLE_SOURCE_COMPONENTS,
  SUPPLIER_IMPACT_DIRECT,
  SUPPLIER_IMPACT_CASCADE,
} from "../queries/cypher.js";

const router = Router();

/** Options for the impact-analysis selectors (one round trip). */
router.get(
  "/options",
  asyncHandler(async (_req, res) => {
    const [suppliers, countries] = await Promise.all([
      runQuery(LIST_SUPPLIERS),
      runQuery(LIST_COUNTRIES),
    ]);
    res.json({
      data: {
        suppliers: suppliers.map((r) => ({
          ...r.get("supplier"),
          country: r.get("country"),
          productCount: r.get("productCount"),
        })),
        countries: countries.map((r) => ({
          ...r.get("country"),
          supplierCount: r.get("supplierCount"),
        })),
      },
    });
  }),
);

/** Single-source risk report. */
router.get(
  "/single-source",
  asyncHandler(async (_req, res) => {
    const records = await runQuery(SINGLE_SOURCE_COMPONENTS);
    res.json({
      data: records.map((r) => ({
        component: r.get("component"),
        suppliers: r.get("suppliers"),
        usedIn: r.get("usedIn"),
        supplierCount: r.get("supplierCount"),
      })),
    });
  }),
);

/**
 * Supplier disruption analysis:
 *  - direct impact   (3-hop traversal)
 *  - cascade impact  (adds SUBSTITUTE_OF hop — the graph-specific query)
 */
router.get(
  "/impact/supplier/:supplierId",
  asyncHandler(async (req, res) => {
    const { supplierId } = req.params;
    const [meta, direct, cascade] = await Promise.all([
      runQuery(
        `MATCH (s:Supplier {id: $supplierId})-[:BASED_IN]->(co:Country)
       RETURN s {.*} AS supplier, co {.*} AS country`,
        { supplierId },
      ),
      runQuery(SUPPLIER_IMPACT_DIRECT, { supplierId }),
      runQuery(SUPPLIER_IMPACT_CASCADE, { supplierId }),
    ]);
    if (!meta.length)
      return res.status(404).json({ error: "Supplier not found" });

    res.json({
      data: {
        ...meta[0].get("supplier"),
        country: meta[0].get("country"),
        directImpact: direct.map((r) => ({
          product: r.get("product"),
          affectedComponents: r.get("affectedComponents"),
          affectedComponentCount: r.get("affectedComponentCount"),
        })),
        cascadeImpact: cascade.map((r) => ({
          product: r.get("product"),
          viaComponents: r.get("viaComponents"),
          affectedComponentCount: r.get("affectedComponentCount"),
        })),
      },
    });
  }),
);

/** Country-level disruption: 4-hop traversal across the whole supply base. */
router.get(
  "/impact/country/:countryCode",
  asyncHandler(async (req, res) => {
    const { countryCode } = req.params;
    const [meta, suppliersInCountry, impact] = await Promise.all([
      runQuery(GET_COUNTRY, { countryCode }),
      runQuery(COUNTRY_SUPPLIERS, { countryCode }),
      runQuery(COUNTRY_IMPACT, { countryCode }),
    ]);
    if (!meta.length)
      return res.status(404).json({ error: "Country not found" });

    res.json({
      data: {
        country: meta[0].get("country"),
        suppliers: suppliersInCountry.map((r) => ({
          supplier: r.get("supplier"),
          componentsSupplied: r.get("componentsSupplied"),
        })),
        impact: impact.map((r) => ({
          product: r.get("product"),
          components: r.get("components"),
          suppliers: r.get("suppliers"),
          affectedComponentCount: r.get("affectedComponentCount"),
        })),
      },
    });
  }),
);

export default router;
