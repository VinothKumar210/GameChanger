import { logger } from '../utils/logger.js';

const userEventCounts = new Map();
const RATE_LIMIT_WINDOW = 60000;
const MAX_EVENTS_PER_WINDOW = 30;

export function socketRateLimiter(socket, next) {
    const userId = socket.userId;

    if (!userId) {
        return next();
    }

    const now = Date.now();
    const userState = userEventCounts.get(userId) || { count: 0, windowStart: now };

    if (now - userState.windowStart > RATE_LIMIT_WINDOW) {
        userState.count = 0;
        userState.windowStart = now;
    }

    userState.count++;
    userEventCounts.set(userId, userState);

    if (userState.count > MAX_EVENTS_PER_WINDOW) {
        logger.warn('SOCKET_RATE', `User ${userId} exceeded rate limit`, {
            count: userState.count,
            limit: MAX_EVENTS_PER_WINDOW
        });
        socket.emit('error', { message: 'Too many requests. Please slow down.' });
        return;
    }

    next();
}

export function createRateLimitedHandler(handler) {
    return async function (data) {
        const socket = this;
        const userId = socket.userId;

        if (!userId) {
            return handler.call(socket, data);
        }

        const now = Date.now();
        const userState = userEventCounts.get(userId) || { count: 0, windowStart: now };

        if (now - userState.windowStart > RATE_LIMIT_WINDOW) {
            userState.count = 0;
            userState.windowStart = now;
        }

        userState.count++;
        userEventCounts.set(userId, userState);

        if (userState.count > MAX_EVENTS_PER_WINDOW) {
            logger.warn('SOCKET_RATE', `User ${userId} exceeded rate limit`);
            socket.emit('error', { message: 'Too many requests. Please slow down.' });
            return;
        }

        return handler.call(socket, data);
    };
}

setInterval(() => {
    const now = Date.now();
    for (const [userId, state] of userEventCounts.entries()) {
        if (now - state.windowStart > RATE_LIMIT_WINDOW * 2) {
            userEventCounts.delete(userId);
        }
    }
}, RATE_LIMIT_WINDOW);
