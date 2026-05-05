import request from "supertest";
import { app } from "../src/api";
import { calculatePricing } from "../src/pricingEngine";
import { getScore, recordSuccess, recordFailure } from "../src/reliabilityScorer";
import { getAnchorsByRoute } from "../src/anchorRegistry";
import { findRoutes } from "../src/routingEngine";

// ── Pricing Engine ────────────────────────────────────────────────────────────
describe("pricingEngine", () => {
  it("calculates fees and receive amount correctly", () => {
    const info = {
      anchor: {} as any,
      fees: { fixed: 1, percent: 1, currency: "USD" },
      fxRate: 1550,
      estimatedSeconds: 60,
    };
    const result = calculatePricing(info, 100);
    // fee = 1 + 1% of 100 = 2; net = 98; receive = 98 * 1550 = 151900
    expect(result.totalCost).toBeCloseTo(2);
    expect(result.receiveAmount).toBeCloseTo(151900);
  });
});

// ── Reliability Scorer ────────────────────────────────────────────────────────
describe("reliabilityScorer", () => {
  it("returns default score for unknown anchor", () => {
    expect(getScore("unknown-anchor")).toBe(0.8);
  });

  it("increases score after successes", () => {
    recordSuccess("test-anchor", 200);
    recordSuccess("test-anchor", 200);
    const score = getScore("test-anchor");
    expect(score).toBeGreaterThan(0.8);
  });

  it("decreases score after failures", () => {
    recordFailure("bad-anchor");
    recordFailure("bad-anchor");
    recordFailure("bad-anchor");
    const score = getScore("bad-anchor");
    expect(score).toBeLessThan(0.8);
  });
});

// ── Anchor Registry ───────────────────────────────────────────────────────────
describe("anchorRegistry", () => {
  it("finds anchors for USD→NGN", () => {
    const anchors = getAnchorsByRoute("USD", "NGN");
    expect(anchors.length).toBeGreaterThan(0);
    anchors.forEach((a) => {
      expect(a.supportedCurrencies).toContain("USD");
      expect(a.supportedCurrencies).toContain("NGN");
    });
  });

  it("returns empty for unsupported pair", () => {
    expect(getAnchorsByRoute("XYZ", "ABC")).toHaveLength(0);
  });
});

// ── Routing Engine ────────────────────────────────────────────────────────────
describe("routingEngine", () => {
  it("returns fastest and cheapest routes for USD→NGN", async () => {
    const result = await findRoutes({ fromCurrency: "USD", toCurrency: "NGN", amount: 100 });
    expect(result.all.length).toBeGreaterThan(0);
    expect(result.fastest).toBeDefined();
    expect(result.cheapest).toBeDefined();
    expect(result.cheapest.receiveAmount).toBeGreaterThanOrEqual(result.all[0].receiveAmount - 0.01);
  });

  it("throws for unsupported currency pair", async () => {
    await expect(findRoutes({ fromCurrency: "XYZ", toCurrency: "ABC", amount: 100 })).rejects.toThrow();
  });
});

// ── REST API ──────────────────────────────────────────────────────────────────
describe("GET /anchors", () => {
  it("returns anchor list", async () => {
    const res = await request(app).get("/anchors");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe("GET /anchors/search", () => {
  it("returns anchors for valid pair", async () => {
    const res = await request(app).get("/anchors/search?from=USD&to=NGN");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns 400 when params missing", async () => {
    const res = await request(app).get("/anchors/search?from=USD");
    expect(res.status).toBe(400);
  });
});

describe("POST /routes", () => {
  it("returns route response for valid request", async () => {
    const res = await request(app)
      .post("/routes")
      .send({ fromCurrency: "USD", toCurrency: "NGN", amount: 100 });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("fastest");
    expect(res.body).toHaveProperty("cheapest");
    expect(res.body).toHaveProperty("all");
  });

  it("returns 400 for missing fields", async () => {
    const res = await request(app).post("/routes").send({ fromCurrency: "USD" });
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid amount", async () => {
    const res = await request(app)
      .post("/routes")
      .send({ fromCurrency: "USD", toCurrency: "NGN", amount: -10 });
    expect(res.status).toBe(400);
  });

  it("returns 400 for unsupported pair", async () => {
    const res = await request(app)
      .post("/routes")
      .send({ fromCurrency: "XYZ", toCurrency: "ABC", amount: 100 });
    expect(res.status).toBe(400);
  });
});

describe("GET /reliability", () => {
  it("returns reliability records array", async () => {
    const res = await request(app).get("/reliability");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
