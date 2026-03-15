import { syncMarkets, startPeriodicSync } from "../services/marketSyncService";

let syncTimer: NodeJS.Timeout | null = null;

export async function initializeApp() {
  console.log("[Startup] Initializing Market Scanner...");

  try {
    // Initial sync on startup
    console.log("[Startup] Running initial market sync...");
    const result = await syncMarkets();
    console.log(`[Startup] Initial sync complete: Kalshi=${result.kalshiCount}, Polymarket=${result.polymarketCount}`);

    // Start periodic sync every 5 minutes
    syncTimer = startPeriodicSync(5 * 60 * 1000);
    console.log("[Startup] Periodic sync started (every 5 minutes)");
  } catch (error) {
    console.error("[Startup] Failed to initialize:", error);
  }
}

export function shutdownApp() {
  console.log("[Shutdown] Stopping Market Scanner...");

  if (syncTimer) {
    clearInterval(syncTimer);
    console.log("[Shutdown] Periodic sync stopped");
  }
}
