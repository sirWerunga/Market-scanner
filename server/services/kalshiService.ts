import axios from "axios";
import { InsertMarket } from "../../drizzle/schema";

const KALSHI_API_BASE = "https://api.kalshi.com/trade-api/v2";

interface KalshiMarket {
  ticker: string;
  event_ticker: string;
  title: string;
  subtitle?: string;
  yes_sub_title?: string;
  no_sub_title?: string;
  yes_bid?: number;
  yes_bid_dollars?: string;
  yes_ask?: number;
  yes_ask_dollars?: string;
  last_price_dollars?: string;
  volume_24h?: number;
  volume_24h_fp?: string;
  status: string;
  expiration_time?: string;
  open_interest?: number;
  open_interest_fp?: string;
  created_time?: string;
}

interface KalshiMarketsResponse {
  markets: KalshiMarket[];
  cursor?: string;
}

export async function fetchKalshiMarkets(limit = 100, cursor?: string): Promise<{ markets: InsertMarket[]; nextCursor?: string }> {
  try {
    const params = new URLSearchParams({
      limit: Math.min(limit, 1000).toString(),
      status: "open",
    });

    if (cursor) {
      params.append("cursor", cursor);
    }

    const response = await axios.get<KalshiMarketsResponse>(
      `${KALSHI_API_BASE}/markets?${params.toString()}`,
      {
        timeout: 10000,
      }
    );

    const normalizedMarkets: InsertMarket[] = response.data.markets.map((market) => ({
      externalId: `kalshi-${market.ticker}`,
      platform: "kalshi",
      title: market.title,
      description: market.subtitle || market.yes_sub_title || market.no_sub_title,
      category: extractCategoryFromTicker(market.event_ticker),
      tags: extractTagsFromTicker(market.event_ticker),
      price: market.last_price_dollars || "0.5",
      yesBid: market.yes_bid_dollars,
      yesAsk: market.yes_ask_dollars,
      volume24h: market.volume_24h_fp || market.volume_24h?.toString(),
      status: normalizeStatus(market.status),
      expirationTime: market.expiration_time ? new Date(market.expiration_time) : undefined,
      openInterest: market.open_interest_fp || market.open_interest?.toString(),
    }));

    return {
      markets: normalizedMarkets,
      nextCursor: response.data.cursor,
    };
  } catch (error) {
    console.error("[Kalshi] Failed to fetch markets:", error);
    throw error;
  }
}

export async function fetchAllKalshiMarkets(): Promise<InsertMarket[]> {
  const allMarkets: InsertMarket[] = [];
  let cursor: string | undefined;
  let attempts = 0;
  const maxAttempts = 50; // Prevent infinite loops

  try {
    while (attempts < maxAttempts) {
      const { markets, nextCursor } = await fetchKalshiMarkets(1000, cursor);
      allMarkets.push(...markets);

      if (!nextCursor) {
        break;
      }

      cursor = nextCursor;
      attempts++;

      // Add a small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    console.log(`[Kalshi] Fetched ${allMarkets.length} markets`);
    return allMarkets;
  } catch (error) {
    console.error("[Kalshi] Failed to fetch all markets:", error);
    return allMarkets; // Return partial results
  }
}

function normalizeStatus(status: string): "open" | "closed" | "settled" | "paused" {
  const statusMap: Record<string, "open" | "closed" | "settled" | "paused"> = {
    open: "open",
    unopened: "paused",
    closed: "closed",
    settled: "settled",
    paused: "paused",
  };
  return statusMap[status] || "paused";
}

function extractCategoryFromTicker(ticker: string): string {
  // Kalshi tickers often follow patterns like "ELECT-2024-PRES-WINNER"
  // Extract the main category from the ticker
  const parts = ticker.split("-");
  if (parts[0]) {
    return parts[0].toLowerCase();
  }
  return "general";
}

function extractTagsFromTicker(ticker: string): string {
  // Convert ticker to tags
  // e.g., "ELECT-2024-PRES-WINNER" -> "elect, 2024, pres, winner"
  return ticker.split("-").join(", ").toLowerCase();
}
