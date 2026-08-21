import { Router } from "express";
import { runQuery } from "../db.js";
import { asyncHandler } from "../utils.js";
import { GET_STATS, GRAPH_NODES, GRAPH_LINKS } from "../queries/cypher.js";

const router = Router();

router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const records = await runQuery(GET_STATS);
    res.json({ data: records[0]?.toObject() ?? {} });
  }),
);

/** Whole-graph snapshot for the network visualization. */
router.get(
  "/network",
  asyncHandler(async (_req, res) => {
    const [nodes, links] = await Promise.all([
      runQuery(GRAPH_NODES),
      runQuery(GRAPH_LINKS),
    ]);
    res.json({
      data: {
        nodes: nodes.map((r) => ({
          label: r.get("label"),
          id: r.get("id"),
          props: r.get("props"),
        })),
        links: links.map((r) => ({
          type: r.get("type"),
          source: r.get("source"),
          target: r.get("target"),
        })),
      },
    });
  }),
);

export default router;
