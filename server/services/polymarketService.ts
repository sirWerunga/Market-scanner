import axios from "axios";
import { InsertMarket } from "../../drizzle/schema";

const POLYMARKET_API_BASE = "https://gamma-api.polymarket.com";

interface PolymarketMarket {
  id: string;
  question: string;
  slug?: string;
  description?: string;
  outcomePrices?: string; // JSON string of prices
  volume24hr?: number;
  volume?: number;
  active?: boolean;
  closed?: boolean;
  createdAt?: number;
  endDate?: number;
  resolutionSource?: string;
  tags?: string[];
}

interface PolymarketEvent {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  markets?: PolymarketMarket[];
  volume24hr?: number;
  active?: boolean;
  closed?: boolean;
  createdAt?: number;
  endDate?: number;
  tags?: string[];
}

interface PolymarketEventsResponse {
  data: PolymarketEvent[];
  next?: string;
}

export async function fetchPolymarketEvents(limit = 100, offset = 0): Promise<{ markets: InsertMarket[]; hasMore: boolean }> {
  try {
    const response = await axios.get<PolymarketEventsResponse>(
      `${POLYMARKET_API_BASE}/events`,
      {
        params: {
          active: true,
          closed: false,
          limit,
          offset,
        },
        timeout: 10000,
      }
    );

    const normalizedMarkets: InsertMarket[] = [];

    for (const event of response.data.data) {
      if (event.markets) {
        for (const market of event.markets) {
          normalizedMarkets.push({
            externalId: `polymarket-${market.id}`,
            platform: "polymarket",
            title: market.question || event.title,
            description: market.description || event.description,
            category: extractCategoryFromTags(event.tags),
            tags: (event.tags || []).join(", "),
            price: extractPriceFromOutcomes(market.outcomePrices),
            outcomePrices: market.outcomePrices,
            volume24h: (market.volume24hr || market.volume || 0).toString(),
            status: event.active ? "open" : event.closed ? "closed" : "paused",
            expirationTime: event.endDate ? new Date(event.endDate * 1000) : undefined,
          });
        }
      } else {
        // If no markets, treat the event itself as a market
        normalizedMarkets.push({
          externalId: `polymarket-${event.id}`,
          platform: "polymarket",
          title: event.title,
          description: event.description,
          category: extractCategoryFromTags(event.tags),
          tags: (event.tags || []).join(", "),
          price: "0.5",
          volume24h: (event.volume24hr || 0).toString(),
          status: event.active ? "open" : event.closed ? "closed" : "paused",
          expirationTime: event.endDate ? new Date(event.endDate * 1000) : undefined,
        });
      }
    }

    return {
      markets: normalizedMarkets,
      hasMore: !!response.data.next,
    };
  } catch (error) {
    console.error("[Polymarket] Failed to fetch events:", error);
    throw error;
  }
}

export async function fetchAllPolymarketMarkets(): Promise<InsertMarket[]> {
  const allMarkets: InsertMarket[] = [];
  let offset = 0;
  const limit = 100;
  let hasMore = true;
  let attempts = 0;
  const maxAttempts = 50; // Prevent infinite loops

  try {
    while (hasMore && attempts < maxAttempts) {
      const { markets, hasMore: more } = await fetchPolymarketEvents(limit, offset);
      allMarkets.push(...markets);
      hasMore = more;
      offset += limit;
      attempts++;

      // Add a small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    console.log(`[Polymarket] Fetched ${allMarkets.length} markets`);
    return allMarkets;
  } catch (error) {
    console.error("[Polymarket] Failed to fetch all markets:", error);
    return allMarkets; // Return partial results
  }
}

function extractCategoryFromTags(tags?: string[]): string {
  if (!tags || tags.length === 0) {
    return "general";
  }
  // Use the first tag as the primary category
  return tags[0].toLowerCase();
}

function extractPriceFromOutcomes(outcomePrices?: string): string {
  if (!outcomePrices) {
    return "0.5";
  }

  try {
    const prices = JSON.parse(outcomePrices);
    if (Array.isArray(prices) && prices.length > 0) {
      // For binary markets, return the first outcome price
      return prices[0].toString();
    }
  } catch (e) {
    console.warn("[Polymarket] Failed to parse outcome prices:", outcomePrices);
  }

  return "0.5";
}
