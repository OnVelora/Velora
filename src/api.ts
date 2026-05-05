import express, { Request, Response, NextFunction } from "express";
import { findRoutes } from "./routingEngine";
import { getAnchors, getAnchorsByRoute } from "./anchorRegistry";
import { getAllRecords } from "./reliabilityScorer";

export const app = express();
app.use(express.json());

// GET /anchors — list all registered anchors
app.get("/anchors", (_req: Request, res: Response) => {
  res.json(getAnchors());
});

// GET /anchors/search?from=USD&to=NGN — anchors supporting a currency pair
app.get("/anchors/search", (req: Request, res: Response) => {
  const { from, to } = req.query as { from?: string; to?: string };
  if (!from || !to) {
    res.status(400).json({ error: "from and to query params required" });
    return;
  }
  res.json(getAnchorsByRoute(from, to));
});

// POST /routes — find optimal routes
// Body: { fromCurrency, toCurrency, amount }
app.post("/routes", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fromCurrency, toCurrency, amount } = req.body;
    if (!fromCurrency || !toCurrency || !amount) {
      res.status(400).json({ error: "fromCurrency, toCurrency, and amount are required" });
      return;
    }
    if (typeof amount !== "number" || amount <= 0) {
      res.status(400).json({ error: "amount must be a positive number" });
      return;
    }
    const result = await findRoutes({ fromCurrency, toCurrency, amount });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /reliability — anchor reliability records
app.get("/reliability", (_req: Request, res: Response) => {
  res.json(getAllRecords());
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ error: err.message });
});
