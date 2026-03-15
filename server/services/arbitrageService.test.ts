import { describe, it, expect } from "vitest";
import { findArbitrageOpportunities, getArbitrageDirection } from "./arbitrageService";
import { Market } from "../../drizzle/schema";

const createMockMarket = (overrides: Partial<Market> = {}): Market => ({
  id: 1,
  externalId: "test-1",
  platform: "kalshi",
  title: "Test Market",
  description: null,
  category: null,
  tags: null,
  price: "0.5",
  yesBid: null,
  yesAsk: null,
  outcomePrices: null,
  volume24h: null,
  status: "open",
  expirationTime: null,
  openInterest: null,
  lastUpdated: new Date(),
  createdAt: new Date(),
  ...overrides,
});

describe("arbitrageService", () => {
  describe("findArbitrageOpportunities", () => {
    it("should find matching markets with price differences", () => {
      const kalshiMarkets: Market[] = [
        createMockMarket({
          id: 1,
          externalId: "kalshi-1",
          platform: "kalshi",
          title: "Will Bitcoin reach $100k by 2025?",
          price: "0.3",
        }),
      ];

      const polymarketMarkets: Market[] = [
        createMockMarket({
          id: 2,
          externalId: "polymarket-1",
          platform: "polymarket",
          title: "Will Bitcoin reach $100k by 2025?",
          price: "0.6",
        }),
      ];

      const opportunities = findArbitrageOpportunities(kalshiMarkets, polymarketMarkets, 0.8);

      expect(opportunities).toHaveLength(1);
      expect(opportunities[0].similarityScore).toBeGreaterThan(0.8);
      expect(opportunities[0].arbitragePercentage).toBeGreaterThan(0);
    });

    it("should not find opportunities below similarity threshold", () => {
      const kalshiMarkets: Market[] = [
        createMockMarket({
          id: 1,
          externalId: "kalshi-1",
          platform: "kalshi",
          title: "Market A",
          price: "0.3",
        }),
      ];

      const polymarketMarkets: Market[] = [
        createMockMarket({
          id: 2,
          externalId: "polymarket-1",
          platform: "polymarket",
          title: "Completely Different Market",
          price: "0.6",
        }),
      ];

      const opportunities = findArbitrageOpportunities(kalshiMarkets, polymarketMarkets, 0.9);

      expect(opportunities).toHaveLength(0);
    });

    it("should not find opportunities below arbitrage percentage threshold", () => {
      const kalshiMarkets: Market[] = [
        createMockMarket({
          id: 1,
          externalId: "kalshi-1",
          platform: "kalshi",
          title: "Test Market",
          price: "0.48",
        }),
      ];

      const polymarketMarkets: Market[] = [
        createMockMarket({
          id: 2,
          externalId: "polymarket-1",
          platform: "polymarket",
          title: "Test Market",
          price: "0.52",
        }),
      ];

      const opportunities = findArbitrageOpportunities(kalshiMarkets, polymarketMarkets, 0.7, 10);

      expect(opportunities).toHaveLength(0);
    });

    it("should sort opportunities by arbitrage percentage", () => {
      const kalshiMarkets: Market[] = [
        createMockMarket({
          id: 1,
          externalId: "kalshi-1",
          platform: "kalshi",
          title: "Market A",
          price: "0.2",
        }),
        createMockMarket({
          id: 2,
          externalId: "kalshi-2",
          platform: "kalshi",
          title: "Market B",
          price: "0.1",
        }),
      ];

      const polymarketMarkets: Market[] = [
        createMockMarket({
          id: 3,
          externalId: "polymarket-1",
          platform: "polymarket",
          title: "Market A",
          price: "0.8",
        }),
        createMockMarket({
          id: 4,
          externalId: "polymarket-2",
          platform: "polymarket",
          title: "Market B",
          price: "0.9",
        }),
      ];

      const opportunities = findArbitrageOpportunities(kalshiMarkets, polymarketMarkets, 0.7, 1);

      expect(opportunities.length).toBeGreaterThan(0);
      // Should be sorted by arbitrage percentage (highest first)
      for (let i = 0; i < opportunities.length - 1; i++) {
        expect(opportunities[i].arbitragePercentage).toBeGreaterThanOrEqual(
          opportunities[i + 1].arbitragePercentage
        );
      }
    });
  });

  describe("getArbitrageDirection", () => {
    it("should recommend buying on cheaper platform", () => {
      const opportunity = {
        kalshiMarket: createMockMarket({
          platform: "kalshi",
          price: "0.3",
        }),
        polymarketMarket: createMockMarket({
          platform: "polymarket",
          price: "0.7",
        }),
        similarityScore: 0.9,
        priceDifference: 0.4,
        arbitragePercentage: 57.14,
      };

      const direction = getArbitrageDirection(opportunity);

      expect(direction.buyOn).toBe("Kalshi");
      expect(direction.sellOn).toBe("Polymarket");
      expect(direction.expectedProfit).toBeCloseTo(57.14, 1);
    });

    it("should recommend buying on Polymarket when it's cheaper", () => {
      const opportunity = {
        kalshiMarket: createMockMarket({
          platform: "kalshi",
          price: "0.7",
        }),
        polymarketMarket: createMockMarket({
          platform: "polymarket",
          price: "0.3",
        }),
        similarityScore: 0.9,
        priceDifference: 0.4,
        arbitragePercentage: 57.14,
      };

      const direction = getArbitrageDirection(opportunity);

      expect(direction.buyOn).toBe("Polymarket");
      expect(direction.sellOn).toBe("Kalshi");
      expect(direction.expectedProfit).toBeCloseTo(57.14, 1);
    });
  });
});
