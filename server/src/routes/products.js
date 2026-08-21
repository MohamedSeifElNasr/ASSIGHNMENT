import { Router } from "express";
import { runQuery } from "../db.js";
import { asyncHandler } from "../utils.js";
import {
  LIST_PRODUCTS,
  GET_PRODUCT,
  GET_PRODUCT_BOM,
} from "../queries/cypher.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const records = await runQuery(LIST_PRODUCTS);
    res.json({
      data: records.map((r) => ({
        ...r.get("product"),
        componentCount: r.get("componentCount"),
      })),
    });
  }),
);

router.get(
  "/:productId",
  asyncHandler(async (req, res) => {
    const records = await runQuery(GET_PRODUCT, {
      productId: req.params.productId,
    });
    if (!records.length)
      return res.status(404).json({ error: "Product not found" });
    const r = records[0];
    res.json({
      data: { ...r.get("product"), componentCount: r.get("componentCount") },
    });
  }),
);

/** Multi-hop bill of materials: component → suppliers → country. */
router.get(
  "/:productId/bom",
  asyncHandler(async (req, res) => {
    const records = await runQuery(GET_PRODUCT_BOM, {
      productId: req.params.productId,
    });
    res.json({
      data: records.map((r) => ({
        ...r.get("component"),
        quantity: r.get("quantity"),
        suppliers: r.get("suppliers"),
      })),
    });
  }),
);

export default router;
