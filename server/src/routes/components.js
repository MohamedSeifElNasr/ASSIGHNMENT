import { Router } from "express";
import { runQuery } from "../db.js";
import { asyncHandler } from "../utils.js";
import { GET_COMPONENT_ALTERNATIVES } from "../queries/cypher.js";

const router = Router();

router.get(
  "/:componentId/alternatives",
  asyncHandler(async (req, res) => {
    const records = await runQuery(GET_COMPONENT_ALTERNATIVES, {
      componentId: req.params.componentId,
    });
    if (!records.length)
      return res.status(404).json({ error: "Component not found" });
    const r = records[0];
    res.json({
      data: {
        component: r.get("component"),
        alternatives: r.get("alternatives"),
      },
    });
  }),
);

export default router;
