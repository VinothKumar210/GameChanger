import Redis from 'ioredis';

let redis = null;

export function getRedis() {
    if (!redis) {
        const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
        redis = new Redis(redisUrl, {
            maxRetriesPerRequest: 3,
            retryDelayOnFailover: 100,
            lazyConnect: true
        });

        redis.on('error', (err) => {
            console.error('Redis connection error:', err.message);
        });

        redis.on('connect', () => {
            console.log('Redis connected');
        });
    }
    return redis;
}

export async function cacheGet(key) {
    try {
        const redis = getRedis();
        const data = await redis.get(key);
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('Cache get error:', error.message);
        return null;
    }
}

export async function cacheSet(key, value, ttlSeconds = 300) {
    try {
        const redis = getRedis();
        await redis.setex(key, ttlSeconds, JSON.stringify(value));
    } catch (error) {
        console.error('Cache set error:', error.message);
    }
}

export async function cacheDelete(key) {
    try {
        const redis = getRedis();
        await redis.del(key);
    } catch (error) {
        console.error('Cache delete error:', error.message);
    }
}
