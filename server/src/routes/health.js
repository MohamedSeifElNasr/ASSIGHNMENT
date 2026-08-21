import { Router } from "express";
import { verifyConnectivity } from "../db.js";
import { asyncHandler } from "../utils.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const db = await verifyConnectivity();
    res.json({ status: "ok", database: db, time: new Date().toISOString() });
  }),
);

export default router;
