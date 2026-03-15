import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  getAllMarkets,
  getMarketsByPlatform,
  getMarketsByCategory,
  searchMarkets,
  getCategories,
  getMarketCount,
} from "./db";
import {
  findArbitrageOpportunities,
  getArbitrageDirection,
} from "./services/arbitrageService";
import { syncMarkets, isSyncInProgress, getLastSyncTime } from "./services/marketSyncService";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Market queries
  markets: router({
    /**
     * Get all markets with pagination
     */
    getAll: publicProcedure
      .input(
        z.object({
          limit: z.number().int().min(1).max(1000).default(100),
          offset: z.number().int().min(0).default(0),
        })
      )
      .query(async ({ input }) => {
        const markets = await getAllMarkets(input.limit, input.offset);
        const total = await getMarketCount();
        return {
          markets,
          total,
          limit: input.limit,
          offset: input.offset,
        };
      }),

    /**
     * Get markets from a specific platform
     */
    getByPlatform: publicProcedure
      .input(
        z.object({
          platform: z.enum(["kalshi", "polymarket"]),
          status: z.enum(["open", "closed", "settled", "paused"]).optional(),
        })
      )
      .query(async ({ input }) => {
        return await getMarketsByPlatform(input.platform, input.status);
      }),

    /**
     * Get markets by category
     */
    getByCategory: publicProcedure
      .input(
        z.object({
          category: z.string().min(1),
        })
      )
      .query(async ({ input }) => {
        return await getMarketsByCategory(input.category);
      }),

    /**
     * Search markets across both platforms
     */
    search: publicProcedure
      .input(
        z.object({
          searchTerm: z.string().min(1),
          platform: z.enum(["kalshi", "polymarket"]).optional(),
        })
      )
      .query(async ({ input }) => {
        return await searchMarkets(input.searchTerm, input.platform);
      }),

    /**
     * Get all available categories
     */
    getCategories: publicProcedure.query(async () => {
      return await getCategories();
    }),

    /**
     * Get arbitrage opportunities
     */
    getArbitrageOpportunities: publicProcedure
      .input(
        z.object({
          minSimilarityScore: z.number().min(0).max(1).default(0.7),
          minArbitragePercentage: z.number().min(0).default(5),
        })
      )
      .query(async ({ input }) => {
        const kalshiMarkets = await getMarketsByPlatform("kalshi", "open");
        const polymarketMarkets = await getMarketsByPlatform("polymarket", "open");

        const opportunities = findArbitrageOpportunities(
          kalshiMarkets,
          polymarketMarkets,
          input.minSimilarityScore,
          input.minArbitragePercentage
        );

        // Enrich opportunities with trading direction
        return opportunities.map((opp) => ({
          ...opp,
          direction: getArbitrageDirection(opp),
        }));
      }),

    /**
     * Manually trigger a market sync
     */
    sync: publicProcedure.mutation(async () => {
      if (isSyncInProgress()) {
        return {
          success: false,
          message: "Sync already in progress",
        };
      }

      const result = await syncMarkets();
      return {
        success: true,
        kalshiCount: result.kalshiCount,
        polymarketCount: result.polymarketCount,
        lastSyncTime: getLastSyncTime(),
      };
    }),

    /**
     * Get sync status
     */
    getSyncStatus: publicProcedure.query(async () => {
      return {
        isSyncing: isSyncInProgress(),
        lastSyncTime: getLastSyncTime(),
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
