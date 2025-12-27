import { cacheGet, cacheSet } from '../config/cache.js';
import { logger } from '../utils/logger.js';

const DEFAULT_LIMITS = {
    api: { requests: 100, windowSeconds: 60 },
    auth: { requests: 10, windowSeconds: 60 },
    message: { requests: 30, windowSeconds: 60 },
    botCommand: { requests: 10, windowSeconds: 60 },
    statsRefresh: { requests: 5, windowSeconds: 300 }
};

async function getCounter(key) {
    try {
        const data = await cacheGet(key);
        return data || { count: 0, resetAt: Date.now() };
    } catch (error) {
        return { count: 0, resetAt: Date.now() };
    }
}

async function incrementCounter(key, windowSeconds) {
    try {
        const counter = await getCounter(key);
        const now = Date.now();

        if (now > counter.resetAt) {
            counter.count = 1;
            counter.resetAt = now + (windowSeconds * 1000);
        } else {
            counter.count++;
        }

        await cacheSet(key, counter, windowSeconds + 10);
        return counter;
    } catch (error) {
        return { count: 1, resetAt: Date.now() + (windowSeconds * 1000) };
    }
}

function getIdentifier(req) {
    const userId = req.user?.uid;
    if (userId) return `user:${userId}`;

    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    return `ip:${ip}`;
}

export function createRateLimiter(limitType = 'api') {
    const limits = DEFAULT_LIMITS[limitType] || DEFAULT_LIMITS.api;

    return async (req, res, next) => {
        const identifier = getIdentifier(req);
        const key = `ratelimit:${limitType}:${identifier}`;

        try {
            const counter = await incrementCounter(key, limits.windowSeconds);

            res.setHeader('X-RateLimit-Limit', limits.requests);
            res.setHeader('X-RateLimit-Remaining', Math.max(0, limits.requests - counter.count));
            res.setHeader('X-RateLimit-Reset', Math.ceil(counter.resetAt / 1000));

            if (counter.count > limits.requests) {
                logger.warn('RATE_LIMIT', `Rate limit exceeded for ${identifier}`, {
                    limitType,
                    count: counter.count,
                    limit: limits.requests
                });

                return res.status(429).json({
                    error: 'Too many requests. Please try again later.',
                    retryAfter: Math.ceil((counter.resetAt - Date.now()) / 1000)
                });
            }

            next();
        } catch (error) {
            next();
        }
    };
}

export async function checkSocketRateLimit(userId, limitType = 'message') {
    const limits = DEFAULT_LIMITS[limitType] || DEFAULT_LIMITS.message;
    const key = `ratelimit:socket:${limitType}:user:${userId}`;

    try {
        const counter = await incrementCounter(key, limits.windowSeconds);

        if (counter.count > limits.requests) {
            logger.warn('SOCKET_RATE', `Socket rate limit exceeded for user:${userId}`, {
                limitType,
                count: counter.count
            });
            return false;
        }

        return true;
    } catch (error) {
        return true;
    }
}

export async function checkConnectionFlood(ip) {
    const key = `ratelimit:connect:ip:${ip}`;
    const limits = { requests: 20, windowSeconds: 60 };

    try {
        const counter = await incrementCounter(key, limits.windowSeconds);

        if (counter.count > limits.requests) {
            logger.warn('CONN_FLOOD', `Connection flood detected from ${ip}`, {
                count: counter.count
            });
            return false;
        }

        return true;
    } catch (error) {
        return true;
    }
}

export const apiRateLimiter = createRateLimiter('api');
export const authRateLimiter = createRateLimiter('auth');
export const statsRefreshRateLimiter = createRateLimiter('statsRefresh');
