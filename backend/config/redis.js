import { Redis } from '@upstash/redis';

// In-Memory fallback implementation if Upstash credentials are not supplied
class InMemoryRedisFallback {
  constructor() {
    this.store = new Map();
    this.zsets = new Map();
    console.log('[Redis] Running with in-memory Redis fallback cache. Configure UPSTASH_REDIS_REST_URL to use cloud Upstash.');
  }

  async get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expiry && Date.now() > item.expiry) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  async set(key, value, opts = {}) {
    let expiry = null;
    if (opts.ex) {
      expiry = Date.now() + opts.ex * 1000;
    }
    this.store.set(key, { value, expiry });
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    this.zsets.delete(key);
    return 1;
  }

  // Sorted Set for ratings leaderboard (ZADD, ZREVRANGE, ZSCORE)
  async zadd(key, { score, member }) {
    if (!this.zsets.has(key)) {
      this.zsets.set(key, new Map());
    }
    const set = this.zsets.get(key);
    set.set(String(member), Number(score));
    return 1;
  }

  async zscore(key, member) {
    const set = this.zsets.get(key);
    if (!set || !set.has(String(member))) return null;
    return set.get(String(member));
  }

  async zrevrange(key, start, stop, opts = {}) {
    const set = this.zsets.get(key);
    if (!set) return [];

    // Sort members descending by score
    const entries = Array.from(set.entries()).sort((a, b) => b[1] - a[1]);
    const sliced = entries.slice(start, stop === -1 ? undefined : stop + 1);

    if (opts.withScores) {
      const result = [];
      for (const [member, score] of sliced) {
        result.push(member, score);
      }
      return result;
    }
    return sliced.map(e => e[0]);
  }
}

let redisClient;

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

if (upstashUrl && upstashToken && !upstashUrl.includes('placeholder')) {
  try {
    redisClient = new Redis({
      url: upstashUrl,
      token: upstashToken,
    });
    console.log('[Redis] Connected to Upstash Serverless Redis');
  } catch (err) {
    console.warn('[Redis] Failed to initialize Upstash client, falling back to in-memory:', err.message);
    redisClient = new InMemoryRedisFallback();
  }
} else {
  redisClient = new InMemoryRedisFallback();
}

/**
 * Service Provider Rating Cache & Leaderboard Helper using Redis
 */
export const RatingCache = {
  // Update provider rating score in the Redis leaderboard
  async updateProviderRating(providerId, averageRating, ratingCount) {
    try {
      const key = 'leaderboard:providers:rating';
      // Upstash accepts { score, member }
      await redisClient.zadd(key, { score: Number(averageRating), member: providerId.toString() });

      // Also cache detailed provider rating metadata
      const metaKey = `provider:${providerId}:rating_meta`;
      await redisClient.set(metaKey, JSON.stringify({
        averageRating: Number(averageRating),
        ratingCount: Number(ratingCount),
        updatedAt: new Date().toISOString()
      }), { ex: 86400 }); // cache 24 hours
    } catch (err) {
      console.error('[Redis RatingCache.updateProviderRating error]', err.message);
    }
  },

  // Get Top Rated Provider IDs from Redis Leaderboard
  async getTopProviderIds(limit = 6) {
    try {
      const key = 'leaderboard:providers:rating';
      // Get top providers ranked by score descending
      const providerIds = await redisClient.zrevrange(key, 0, limit - 1);
      return providerIds || [];
    } catch (err) {
      console.error('[Redis RatingCache.getTopProviderIds error]', err.message);
      return [];
    }
  },

  // Cache any general query (e.g. categories, statistics)
  async getCached(key) {
    try {
      const data = await redisClient.get(key);
      if (!data) return null;
      return typeof data === 'string' ? JSON.parse(data) : data;
    } catch {
      return null;
    }
  },

  async setCached(key, value, expirySeconds = 300) {
    try {
      await redisClient.set(key, JSON.stringify(value), { ex: expirySeconds });
    } catch (err) {
      console.error('[Redis RatingCache.setCached error]', err.message);
    }
  },

  async invalidate(key) {
    try {
      await redisClient.del(key);
    } catch (err) {
      console.error('[Redis RatingCache.invalidate error]', err.message);
    }
  }
};

export default redisClient;
