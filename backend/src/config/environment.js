import { logger } from '../utils/logger.js';

const REQUIRED_ENV_VARS = [
    'MONGODB_URI',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY'
];

const REQUIRED_FOR_GAMES = [
    'RIOT_API_KEY'
];

export function validateEnvironment() {
    const missing = [];
    const warnings = [];

    for (const envVar of REQUIRED_ENV_VARS) {
        if (!process.env[envVar]) {
            missing.push(envVar);
        }
    }

    for (const envVar of REQUIRED_FOR_GAMES) {
        if (!process.env[envVar]) {
            warnings.push(envVar);
        }
    }

    if (missing.length > 0) {
        logger.error('CONFIG', `Missing required environment variables: ${missing.join(', ')}`);
        if (isProduction()) {
            process.exit(1);
        }
    }

    if (warnings.length > 0) {
        logger.warn('CONFIG', `Missing optional environment variables: ${warnings.join(', ')}`);
    }

    return missing.length === 0;
}

export function isProduction() {
    return process.env.NODE_ENV === 'production';
}

export function isDevelopment() {
    return process.env.NODE_ENV !== 'production';
}

export const config = {
    port: parseInt(process.env.PORT || '5000', 10),

    mongodb: {
        uri: process.env.MONGODB_URI
    },

    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379'
    },

    firebase: {
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    },

    riot: {
        apiKey: process.env.RIOT_API_KEY
    },

    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000'
    },

    logging: {
        level: process.env.LOG_LEVEL || (isProduction() ? 'info' : 'debug')
    }
};

export function getSecurityHeaders() {
    if (!isProduction()) return {};

    return {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
    };
}

export function getCorsOptions() {
    return {
        origin: isProduction()
            ? config.cors.origin
            : [config.cors.origin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true
    };
}

export function getSocketCorsOptions() {
    return {
        origin: isProduction()
            ? config.cors.origin
            : [config.cors.origin, 'http://localhost:3000', 'http://127.0.0.1:3000'],
        methods: ['GET', 'POST']
    };
}
