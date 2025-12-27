import express from 'express';
import mongoose from 'mongoose';
import { getRedis } from '../config/cache.js';

const router = express.Router();

async function checkMongoDB() {
    try {
        const state = mongoose.connection.readyState;
        const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

        if (state === 1) {
            await mongoose.connection.db.admin().ping();
            return { status: 'healthy', latency: null };
        }

        return { status: 'unhealthy', state: states[state] || 'unknown' };
    } catch (error) {
        return { status: 'unhealthy', error: error.message };
    }
}

async function checkRedis() {
    try {
        const redis = getRedis();
        const start = Date.now();
        await redis.ping();
        const latency = Date.now() - start;
        return { status: 'healthy', latency: `${latency}ms` };
    } catch (error) {
        return { status: 'degraded', error: error.message };
    }
}

async function checkRiotAPI() {
    try {
        const { cacheGet } = await import('../config/cache.js');
        const circuitState = await cacheGet('riot:circuit:state');

        if (circuitState?.state === 'OPEN') {
            return { status: 'degraded', circuit: 'OPEN' };
        }

        if (circuitState?.state === 'HALF_OPEN') {
            return { status: 'recovering', circuit: 'HALF_OPEN' };
        }

        return { status: 'healthy', circuit: 'CLOSED' };
    } catch (error) {
        return { status: 'unknown', error: error.message };
    }
}

router.get('/', async (req, res) => {
    const [mongodb, redis, riotApi] = await Promise.all([
        checkMongoDB(),
        checkRedis(),
        checkRiotAPI()
    ]);

    const allHealthy = mongodb.status === 'healthy' && redis.status !== 'unhealthy';

    const response = {
        status: allHealthy ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        dependencies: {
            mongodb,
            redis,
            riotApi
        }
    };

    res.status(allHealthy ? 200 : 503).json(response);
});

router.get('/ready', async (req, res) => {
    try {
        const mongoState = mongoose.connection.readyState;

        if (mongoState !== 1) {
            return res.status(503).json({ ready: false, reason: 'MongoDB not connected' });
        }

        res.json({ ready: true });
    } catch (error) {
        res.status(503).json({ ready: false, error: error.message });
    }
});

router.get('/live', (req, res) => {
    res.json({ alive: true, timestamp: new Date().toISOString() });
});

export default router;
