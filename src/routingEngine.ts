import { getAnchorsByRoute, resolveAnchorInfos } from "./anchorRegistry";
import { calculatePricing } from "./pricingEngine";
import { getScore } from "./reliabilityScorer";
import { Route, RouteRequest, RouteResponse } from "./types";

export async function findRoutes(req: RouteRequest): Promise<RouteResponse> {
  const { fromCurrency, toCurrency, amount } = req;

  const anchors = getAnchorsByRoute(fromCurrency, toCurrency);
  if (anchors.length === 0) {
    throw new Error(`No anchors found for ${fromCurrency} → ${toCurrency}`);
  }

  const infos = await resolveAnchorInfos(anchors, fromCurrency, toCurrency, amount);

  const routes: Route[] = infos.map((info) => {
    const pricing = calculatePricing(info, amount);
    return {
      anchor: info.anchor,
      fees: info.fees,
      fxRate: info.fxRate,
      estimatedSeconds: info.estimatedSeconds,
      totalCost: pricing.totalCost,
      receiveAmount: pricing.receiveAmount,
      reliabilityScore: getScore(info.anchor.id),
    };
  });

  // Cheapest = highest receiveAmount
  const cheapest = routes.reduce((a, b) => (a.receiveAmount > b.receiveAmount ? a : b));
  // Fastest = lowest estimatedSeconds, tie-break by reliability
  const fastest = routes.reduce((a, b) =>
    a.estimatedSeconds < b.estimatedSeconds
      ? a
      : b.estimatedSeconds < a.estimatedSeconds
      ? b
      : a.reliabilityScore >= b.reliabilityScore
      ? a
      : b
  );

  return { fastest, cheapest, all: routes };
}
