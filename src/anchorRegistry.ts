import axios from "axios";
import { Anchor, AnchorInfo, FeeInfo } from "./types";

// Seed registry of known Stellar anchors
const ANCHOR_REGISTRY: Anchor[] = [
  {
    id: "circle",
    name: "Circle",
    homeDomain: "circle.com",
    tomlUrl: "https://circle.com/.well-known/stellar.toml",
    supportedCurrencies: ["USD", "EUR"],
    sep10Enabled: true,
    sep31Enabled: true,
  },
  {
    id: "bitso",
    name: "Bitso",
    homeDomain: "bitso.com",
    tomlUrl: "https://bitso.com/.well-known/stellar.toml",
    supportedCurrencies: ["USD", "MXN"],
    sep10Enabled: true,
    sep31Enabled: true,
  },
  {
    id: "flutterwave",
    name: "Flutterwave",
    homeDomain: "flutterwave.com",
    tomlUrl: "https://flutterwave.com/.well-known/stellar.toml",
    supportedCurrencies: ["USD", "NGN", "GHS", "KES"],
    sep10Enabled: true,
    sep31Enabled: true,
  },
  {
    id: "cowrie",
    name: "Cowrie",
    homeDomain: "cowrie.exchange",
    tomlUrl: "https://cowrie.exchange/.well-known/stellar.toml",
    supportedCurrencies: ["USD", "NGN"],
    sep10Enabled: true,
    sep31Enabled: true,
  },
  {
    id: "anclap",
    name: "Anclap",
    homeDomain: "anclap.com",
    tomlUrl: "https://anclap.com/.well-known/stellar.toml",
    supportedCurrencies: ["USD", "ARS", "BRL"],
    sep10Enabled: true,
    sep31Enabled: true,
  },
];

export function getAnchors(): Anchor[] {
  return ANCHOR_REGISTRY;
}

export function getAnchorsByRoute(from: string, to: string): Anchor[] {
  return ANCHOR_REGISTRY.filter(
    (a) =>
      a.supportedCurrencies.includes(from.toUpperCase()) &&
      a.supportedCurrencies.includes(to.toUpperCase())
  );
}

// Attempt to fetch and parse a stellar.toml for live SEP discovery
export async function discoverAnchorInfo(anchor: Anchor): Promise<Partial<AnchorInfo>> {
  try {
    const start = Date.now();
    const res = await axios.get(anchor.tomlUrl, { timeout: 5000 });
    const latencyMs = Date.now() - start;
    const toml = res.data as string;

    const transferServerMatch = toml.match(/TRANSFER_SERVER_SEP0031\s*=\s*"([^"]+)"/);
    const transferServer = transferServerMatch?.[1];

    return { estimatedSeconds: Math.round(latencyMs / 100) * 5 + 30 };
  } catch {
    return {};
  }
}

// Build mock AnchorInfo for anchors that support a given route
export async function resolveAnchorInfos(
  anchors: Anchor[],
  fromCurrency: string,
  toCurrency: string,
  amount: number
): Promise<AnchorInfo[]> {
  return Promise.all(
    anchors.map(async (anchor) => {
      const discovered = await discoverAnchorInfo(anchor);
      const fees = getMockFees(anchor.id, fromCurrency);
      const fxRate = getMockFxRate(fromCurrency, toCurrency);
      return {
        anchor,
        fees,
        fxRate,
        estimatedSeconds: discovered.estimatedSeconds ?? 60,
      };
    })
  );
}

function getMockFees(anchorId: string, currency: string): FeeInfo {
  const feeMap: Record<string, FeeInfo> = {
    circle:      { fixed: 0.25, percent: 0.1, currency },
    bitso:       { fixed: 0.50, percent: 0.2, currency },
    flutterwave: { fixed: 1.00, percent: 0.5, currency },
    cowrie:      { fixed: 0.75, percent: 0.3, currency },
    anclap:      { fixed: 0.30, percent: 0.15, currency },
  };
  return feeMap[anchorId] ?? { fixed: 1.0, percent: 0.5, currency };
}

function getMockFxRate(from: string, to: string): number {
  const pair = `${from.toUpperCase()}_${to.toUpperCase()}`;
  const rates: Record<string, number> = {
    USD_NGN: 1550,
    NGN_USD: 1 / 1550,
    USD_EUR: 0.92,
    EUR_USD: 1.09,
    USD_MXN: 17.2,
    MXN_USD: 1 / 17.2,
    USD_ARS: 900,
    ARS_USD: 1 / 900,
    USD_BRL: 5.1,
    BRL_USD: 1 / 5.1,
    USD_GHS: 15.5,
    GHS_USD: 1 / 15.5,
    USD_KES: 130,
    KES_USD: 1 / 130,
  };
  return rates[pair] ?? 1;
}
