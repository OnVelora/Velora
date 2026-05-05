export interface Anchor {
  id: string;
  name: string;
  homeDomain: string;
  tomlUrl: string;
  supportedCurrencies: string[];
  sep10Enabled: boolean;
  sep31Enabled: boolean;
}

export interface AnchorInfo {
  anchor: Anchor;
  fees: FeeInfo;
  fxRate: number; // units of toCurrency per 1 fromCurrency
  estimatedSeconds: number;
}

export interface FeeInfo {
  fixed: number;
  percent: number; // e.g. 0.5 = 0.5%
  currency: string;
}

export interface RouteRequest {
  fromCurrency: string;
  toCurrency: string;
  amount: number;
}

export interface Route {
  anchor: Anchor;
  fees: FeeInfo;
  fxRate: number;
  estimatedSeconds: number;
  totalCost: number;   // fee in source currency
  receiveAmount: number;
  reliabilityScore: number;
}

export interface RouteResponse {
  fastest: Route;
  cheapest: Route;
  all: Route[];
}

export interface ReliabilityRecord {
  anchorId: string;
  successCount: number;
  failureCount: number;
  totalLatencyMs: number;
  callCount: number;
}
