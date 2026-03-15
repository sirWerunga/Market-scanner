import { fetchAllKalshiMarkets } from "./kalshiService";
import { fetchAllPolymarketMarkets } from "./polymarketService";
import { upsertMarket } from "../db";

let syncInProgress = false;
let lastSyncTime = 0;

export async function syncMarkets(): Promise<{ kalshiCount: number; polymarketCount: number }> {
  if (syncInProgress) {
    console.log("[MarketSync] Sync already in progress, skipping");
    return { kalshiCount: 0, polymarketCount: 0 };
  }

  syncInProgress = true;
  const startTime = Date.now();

  try {
    console.log("[MarketSync] Starting market sync...");

    // Fetch from both platforms in parallel
    const [kalshiMarkets, polymarketMarkets] = await Promise.all([
      fetchAllKalshiMarkets(),
      fetchAllPolymarketMarkets(),
    ]);

    // Upsert all markets into the database
    let kalshiCount = 0;
    let polymarketCount = 0;

    for (const market of kalshiMarkets) {
      const result = await upsertMarket(market);
      if (result) kalshiCount++;
    }

    for (const market of polymarketMarkets) {
      const result = await upsertMarket(market);
      if (result) polymarketCount++;
    }

    lastSyncTime = Date.now();
    const duration = lastSyncTime - startTime;

    console.log(
      `[MarketSync] Sync completed in ${duration}ms. Kalshi: ${kalshiCount}, Polymarket: ${polymarketCount}`
    );

    return { kalshiCount, polymarketCount };
  } catch (error) {
    console.error("[MarketSync] Sync failed:", error);
    return { kalshiCount: 0, polymarketCount: 0 };
  } finally {
    syncInProgress = false;
  }
}

export function getLastSyncTime(): number {
  return lastSyncTime;
}

export function isSyncInProgress(): boolean {
  return syncInProgress;
}

/**
 * Start a periodic sync job that runs at the specified interval (in milliseconds)
 */
export function startPeriodicSync(intervalMs: number = 5 * 60 * 1000): NodeJS.Timeout {
  console.log(`[MarketSync] Starting periodic sync every ${intervalMs}ms`);

  // Run sync immediately
  syncMarkets().catch((error) => console.error("[MarketSync] Initial sync failed:", error));

  // Then run at regular intervals
  return setInterval(() => {
    syncMarkets().catch((error) => console.error("[MarketSync] Periodic sync failed:", error));
  }, intervalMs);
}

export function stopPeriodicSync(timer: NodeJS.Timeout): void {
  console.log("[MarketSync] Stopping periodic sync");
  clearInterval(timer);
}
