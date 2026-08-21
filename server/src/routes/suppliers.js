import { Router } from "express";
import { runQuery } from "../db.js";
import { asyncHandler } from "../utils.js";
import { LIST_SUPPLIERS, GET_SUPPLIER } from "../queries/cypher.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const records = await runQuery(LIST_SUPPLIERS);
    res.json({
      data: records.map((r) => ({
        ...r.get("supplier"),
        country: r.get("country"),
        countryCode: r.get("countryCode"),
        componentCount: r.get("componentCount"),
        productCount: r.get("productCount"),
      })),
    });
  }),
);

router.get(
  "/:supplierId",
  asyncHandler(async (req, res) => {
    const records = await runQuery(GET_SUPPLIER, {
      supplierId: req.params.supplierId,
    });
    if (!records.length)
      return res.status(404).json({ error: "Supplier not found" });
    const r = records[0];
    res.json({
      data: {
        supplier: r.get("supplier"),
        country: r.get("country"),
        factories: r.get("factories"),
        components: r.get("components"),
      },
    });
  }),
);

export default router;
