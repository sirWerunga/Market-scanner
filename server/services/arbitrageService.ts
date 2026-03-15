import { Market } from "../../drizzle/schema";

export interface ArbitrageOpportunity {
  kalshiMarket: Market;
  polymarketMarket: Market;
  similarityScore: number;
  priceDifference: number;
  arbitragePercentage: number;
}

/**
 * Simple string similarity using Levenshtein distance
 * Returns a score between 0 and 1, where 1 is identical
 */
function calculateStringSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1;

  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;

  if (longer.length === 0) return 1;

  const editDistance = getEditDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function getEditDistance(s1: string, s2: string): number {
  const costs: number[] = [];

  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j;
      } else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        }
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }

  return costs[s2.length];
}

/**
 * Extract numeric price from price string
 */
function extractPrice(priceStr?: string | null): number {
  if (!priceStr) return 0.5;
  const parsed = parseFloat(priceStr);
  return isNaN(parsed) ? 0.5 : Math.max(0, Math.min(1, parsed));
}

/**
 * Find arbitrage opportunities between Kalshi and Polymarket markets
 */
export function findArbitrageOpportunities(
  kalshiMarkets: Market[],
  polymarketMarkets: Market[],
  minSimilarityScore: number = 0.7,
  minArbitragePercentage: number = 5
): ArbitrageOpportunity[] {
  const opportunities: ArbitrageOpportunity[] = [];

  for (const kalshiMarket of kalshiMarkets) {
    for (const polymarketMarket of polymarketMarkets) {
      // Calculate title similarity
      const similarityScore = calculateStringSimilarity(
        kalshiMarket.title,
        polymarketMarket.title
      );

      if (similarityScore < minSimilarityScore) {
        continue;
      }

      // Extract prices
      const kalshiPrice = extractPrice(kalshiMarket.price);
      const polymarketPrice = extractPrice(polymarketMarket.price);

      // Calculate price difference
      const priceDifference = Math.abs(kalshiPrice - polymarketPrice);
      const arbitragePercentage = (priceDifference / Math.max(kalshiPrice, polymarketPrice, 0.01)) * 100;

      if (arbitragePercentage >= minArbitragePercentage) {
        opportunities.push({
          kalshiMarket,
          polymarketMarket,
          similarityScore,
          priceDifference,
          arbitragePercentage,
        });
      }
    }
  }

  // Sort by arbitrage percentage (highest first)
  return opportunities.sort((a, b) => b.arbitragePercentage - a.arbitragePercentage);
}

/**
 * Calculate the best trading direction for an arbitrage opportunity
 */
export function getArbitrageDirection(
  opportunity: ArbitrageOpportunity
): { buyOn: string; sellOn: string; expectedProfit: number } {
  const kalshiPrice = extractPrice(opportunity.kalshiMarket.price);
  const polymarketPrice = extractPrice(opportunity.polymarketMarket.price);

  if (kalshiPrice < polymarketPrice) {
    // Buy on Kalshi, sell on Polymarket
    return {
      buyOn: "Kalshi",
      sellOn: "Polymarket",
      expectedProfit: opportunity.arbitragePercentage,
    };
  } else {
    // Buy on Polymarket, sell on Kalshi
    return {
      buyOn: "Polymarket",
      sellOn: "Kalshi",
      expectedProfit: opportunity.arbitragePercentage,
    };
  }
}
