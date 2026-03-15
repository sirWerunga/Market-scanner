import { eq, like, and, or, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, markets, marketComparisons, Market, InsertMarket } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Market-related queries

export async function upsertMarket(market: InsertMarket): Promise<Market | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert market: database not available");
    return null;
  }

  try {
    await db.insert(markets).values(market).onDuplicateKeyUpdate({
      set: {
        title: market.title,
        description: market.description,
        category: market.category,
        tags: market.tags,
        price: market.price,
        yesBid: market.yesBid,
        yesAsk: market.yesAsk,
        outcomePrices: market.outcomePrices,
        volume24h: market.volume24h,
        status: market.status,
        expirationTime: market.expirationTime,
        openInterest: market.openInterest,
        lastUpdated: new Date(),
      },
    });

    const result = await db.select().from(markets).where(eq(markets.externalId, market.externalId)).limit(1);
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to upsert market:", error);
    return null;
  }
}

export async function getMarketsByPlatform(platform: "kalshi" | "polymarket", status?: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get markets: database not available");
    return [];
  }

  try {
    const conditions = status
      ? and(eq(markets.platform, platform), eq(markets.status, status as any))
      : eq(markets.platform, platform);

    return await db.select().from(markets).where(conditions).orderBy(desc(markets.lastUpdated));
  } catch (error) {
    console.error("[Database] Failed to get markets:", error);
    return [];
  }
}

export async function searchMarkets(searchTerm: string, platform?: "kalshi" | "polymarket") {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot search markets: database not available");
    return [];
  }

  try {
    const searchPattern = `%${searchTerm}%`;
    const searchCondition = or(
      like(markets.title, searchPattern),
      like(markets.description, searchPattern),
      like(markets.tags, searchPattern)
    );

    const conditions = platform
      ? and(searchCondition, eq(markets.platform, platform))
      : searchCondition;

    return await db.select().from(markets).where(conditions).orderBy(desc(markets.lastUpdated));
  } catch (error) {
    console.error("[Database] Failed to search markets:", error);
    return [];
  }
}

export async function getCategories() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get categories: database not available");
    return [];
  }

  try {
    const result = await db.selectDistinct({ category: markets.category }).from(markets).where(sql`${markets.category} IS NOT NULL`);
    return result.map(r => r.category).filter(Boolean);
  } catch (error) {
    console.error("[Database] Failed to get categories:", error);
    return [];
  }
}

export async function getMarketsByCategory(category: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get markets by category: database not available");
    return [];
  }

  try {
    return await db.select().from(markets).where(eq(markets.category, category)).orderBy(desc(markets.lastUpdated));
  } catch (error) {
    console.error("[Database] Failed to get markets by category:", error);
    return [];
  }
}

export async function getAllMarkets(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get all markets: database not available");
    return [];
  }

  try {
    return await db.select().from(markets)
      .orderBy(desc(markets.lastUpdated))
      .limit(limit)
      .offset(offset);
  } catch (error) {
    console.error("[Database] Failed to get all markets:", error);
    return [];
  }
}

export async function getMarketCount() {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get market count: database not available");
    return 0;
  }

  try {
    const result = await db.select({ count: sql<number>`COUNT(*)` }).from(markets);
    return result[0]?.count || 0;
  } catch (error) {
    console.error("[Database] Failed to get market count:", error);
    return 0;
  }
}
