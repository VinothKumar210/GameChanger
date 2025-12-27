import { vi } from 'vitest';

vi.mock('../src/config/cache.js', () => ({
    cacheGet: vi.fn().mockResolvedValue(null),
    cacheSet: vi.fn().mockResolvedValue(undefined),
    cacheDelete: vi.fn().mockResolvedValue(undefined),
    getRedis: vi.fn().mockReturnValue({
        ping: vi.fn().mockResolvedValue('PONG'),
        get: vi.fn().mockResolvedValue(null),
        setex: vi.fn().mockResolvedValue('OK'),
        del: vi.fn().mockResolvedValue(1)
    })
}));

vi.mock('firebase-admin', () => ({
    default: {
        auth: () => ({
            verifyIdToken: vi.fn().mockResolvedValue({ uid: 'test-user-id' })
        }),
        initializeApp: vi.fn(),
        credential: {
            cert: vi.fn()
        }
    }
}));

process.env.RIOT_API_KEY = 'test-api-key';
process.env.MONGODB_URI = 'mongodb://localhost:27017/gamechanger-test';
process.env.NODE_ENV = 'test';
