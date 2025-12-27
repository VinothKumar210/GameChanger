import { logger } from '../utils/logger.js';
import { cacheGet, cacheSet } from '../config/cache.js';

const CIRCUIT_STATE_KEY = 'riot:circuit:state';
const CIRCUIT_OPEN_DURATION = 60;
const FAILURE_THRESHOLD = 5;
const FAILURE_WINDOW = 60;

const circuitState = {
    failures: 0,
    lastFailure: null,
    state: 'CLOSED',
    openedAt: null
};

async function getCircuitState() {
    const cached = await cacheGet(CIRCUIT_STATE_KEY);
    if (cached) {
        return cached;
    }
    return circuitState;
}

async function updateCircuitState(newState) {
    await cacheSet(CIRCUIT_STATE_KEY, newState, CIRCUIT_OPEN_DURATION + 10);
    Object.assign(circuitState, newState);
}

export async function isCircuitOpen() {
    const state = await getCircuitState();

    if (state.state === 'OPEN') {
        const elapsed = (Date.now() - state.openedAt) / 1000;
        if (elapsed > CIRCUIT_OPEN_DURATION) {
            await updateCircuitState({
                ...state,
                state: 'HALF_OPEN'
            });
            logger.info('RIOT_CIRCUIT', 'Circuit moved to HALF_OPEN state');
            return false;
        }
        return true;
    }

    return false;
}

export async function recordSuccess() {
    const state = await getCircuitState();

    if (state.state === 'HALF_OPEN') {
        await updateCircuitState({
            failures: 0,
            lastFailure: null,
            state: 'CLOSED',
            openedAt: null
        });
        logger.info('RIOT_CIRCUIT', 'Circuit CLOSED after successful request');
    }
}

export async function recordFailure(error) {
    const state = await getCircuitState();
    const now = Date.now();

    let failures = state.failures;
    if (state.lastFailure && (now - state.lastFailure) / 1000 > FAILURE_WINDOW) {
        failures = 0;
    }

    failures++;

    if (failures >= FAILURE_THRESHOLD || state.state === 'HALF_OPEN') {
        await updateCircuitState({
            failures,
            lastFailure: now,
            state: 'OPEN',
            openedAt: now
        });
        logger.warn('RIOT_CIRCUIT', `Circuit OPENED after ${failures} failures`, {
            error: error?.message
        });
    } else {
        await updateCircuitState({
            ...state,
            failures,
            lastFailure: now
        });
    }
}

export function parseRateLimitHeaders(headers) {
    return {
        appLimit: headers['x-app-rate-limit'],
        appCount: headers['x-app-rate-limit-count'],
        methodLimit: headers['x-method-rate-limit'],
        methodCount: headers['x-method-rate-limit-count'],
        retryAfter: headers['retry-after'] ? parseInt(headers['retry-after']) : null
    };
}

export async function handleRiotResponse(response, requestMeta = {}) {
    const rateLimits = parseRateLimitHeaders(response.headers || {});

    if (response.status === 429) {
        logger.warn('RIOT_API', 'Rate limited', {
            ...requestMeta,
            retryAfter: rateLimits.retryAfter
        });
        await recordFailure(new Error('RATE_LIMIT'));
        throw new Error('RATE_LIMIT');
    }

    if (response.status === 503 || response.status === 500) {
        logger.error('RIOT_API', `Server error: ${response.status}`, requestMeta);
        await recordFailure(new Error(`SERVER_ERROR_${response.status}`));
        throw new Error(`RIOT_SERVER_ERROR`);
    }

    if (response.status === 403) {
        logger.error('RIOT_API', 'API key invalid or expired', requestMeta);
        throw new Error('RIOT_AUTH_ERROR');
    }

    if (response.status >= 400) {
        logger.warn('RIOT_API', `Client error: ${response.status}`, requestMeta);
        return null;
    }

    await recordSuccess();
    return response;
}

export async function withCircuitBreaker(fn, fallback = null) {
    if (await isCircuitOpen()) {
        logger.warn('RIOT_CIRCUIT', 'Request blocked - circuit is OPEN');
        if (fallback !== null) return fallback;
        throw new Error('RIOT_CIRCUIT_OPEN');
    }

    try {
        return await fn();
    } catch (error) {
        if (error.message === 'RATE_LIMIT' || error.message === 'RIOT_SERVER_ERROR') {
            await recordFailure(error);
        }
        throw error;
    }
}
