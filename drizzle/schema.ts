import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Markets table - stores normalized market data from both platforms
 */
export const markets = mysqlTable("markets", {
  id: int("id").autoincrement().primaryKey(),
  /** Unique identifier combining platform and market ticker */
  externalId: varchar("externalId", { length: 255 }).notNull().unique(),
  /** Platform source: 'kalshi' or 'polymarket' */
  platform: mysqlEnum("platform", ["kalshi", "polymarket"]).notNull(),
  /** Market title/question */
  title: text("title").notNull(),
  /** Market description/subtitle */
  description: text("description"),
  /** Category/tag for filtering */
  category: varchar("category", { length: 100 }),
  /** Comma-separated tags for filtering */
  tags: text("tags"),
  /** Current price (0-1 for binary markets) */
  price: varchar("price", { length: 50 }),
  /** Yes bid price (Kalshi specific) */
  yesBid: varchar("yesBid", { length: 50 }),
  /** Yes ask price (Kalshi specific) */
  yesAsk: varchar("yesAsk", { length: 50 }),
  /** Outcome prices as JSON string (Polymarket specific) */
  outcomePrices: text("outcomePrices"),
  /** 24h trading volume */
  volume24h: varchar("volume24h", { length: 50 }),
  /** Market status: open, closed, settled */
  status: mysqlEnum("status", ["open", "closed", "settled", "paused"]).default("open"),
  /** Expiration/close time */
  expirationTime: timestamp("expirationTime"),
  /** Open interest */
  openInterest: varchar("openInterest", { length: 50 }),
  /** Last updated timestamp */
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow(),
  createdAt: timestamp("createdAt").defaultNow(),
});

export type Market = typeof markets.$inferSelect;
export type InsertMarket = typeof markets.$inferInsert;

/**
 * Market comparisons table - stores potential arbitrage opportunities
 */
export const marketComparisons = mysqlTable("marketComparisons", {
  id: int("id").autoincrement().primaryKey(),
  /** Market ID from Kalshi */
  kalshiMarketId: int("kalshiMarketId"),
  /** Market ID from Polymarket */
  polymarketMarketId: int("polymarketMarketId"),
  /** Similarity score (0-1) based on title matching */
  similarityScore: varchar("similarityScore", { length: 50 }),
  /** Price difference between platforms */
  priceDifference: varchar("priceDifference", { length: 50 }),
  /** Arbitrage opportunity indicator */
  arbitrageOpportunity: varchar("arbitrageOpportunity", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export type MarketComparison = typeof marketComparisons.$inferSelect;
export type InsertMarketComparison = typeof marketComparisons.$inferInsert;