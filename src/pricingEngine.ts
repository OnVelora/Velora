import { AnchorInfo, FeeInfo } from "./types";

export interface PricingResult {
  totalCost: number;   // total fee in source currency
  receiveAmount: number;
  effectiveRate: number;
  slippageEstimate: number; // percentage
}

export function calculatePricing(info: AnchorInfo, amount: number): PricingResult {
  const { fees, fxRate } = info;
  const percentFee = amount * (fees.percent / 100);
  const totalCost = fees.fixed + percentFee;
  const netAmount = amount - totalCost;
  const receiveAmount = netAmount * fxRate;
  const effectiveRate = receiveAmount / amount;
  // Slippage estimate: larger amounts get slightly worse rates (0.01% per $1000)
  const slippageEstimate = Math.min((amount / 1000) * 0.01, 0.5);

  return { totalCost, receiveAmount, effectiveRate, slippageEstimate };
}
