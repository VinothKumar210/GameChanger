import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import connectDB from './config/db.js';
import {
    config,
    validateEnvironment,
    isProduction,
    getCorsOptions,
    getSocketCorsOptions,
    getSecurityHeaders
} from './config/environment.js';
import authRoutes from './routes/auth.js';
import communityRoutes from './routes/communities.js';
import userRoutes from './routes/users.js';
import inviteRoutes from './routes/invites.js';
import notificationRoutes from './routes/notifications.js';
import messageRoutes from './routes/messages.js';
import pubgRoutes from './routes/pubg.js';
import gameIdentityRoutes from './routes/gameIdentity.js';
import healthRoutes from './routes/health.js';
import { setupSocketHandlers } from './socket/handlers.js';
import { logger, requestLogger, errorHandler } from './utils/logger.js';
import { apiRateLimiter, authRateLimiter } from './middleware/rateLimiter.js';

validateEnvironment();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: getSocketCorsOptions()
});

app.use(cors(getCorsOptions()));

if (isProduction()) {
    app.set('trust proxy', 1);

    app.use((req, res, next) => {
        const headers = getSecurityHeaders();
        for (const [key, value] of Object.entries(headers)) {
            res.setHeader(key, value);
        }
        next();
    });
}

app.use(express.json({ limit: '100kb' }));
app.use(requestLogger);

app.use('/api/auth', authRateLimiter, authRoutes);
app.use('/api/communities', apiRateLimiter, communityRoutes);
app.use('/api/users', apiRateLimiter, userRoutes);
app.use('/api/invites', apiRateLimiter, inviteRoutes);
app.use('/api/notifications', apiRateLimiter, notificationRoutes);
app.use('/api/messages', apiRateLimiter, messageRoutes);
app.use('/api/pubg', apiRateLimiter, pubgRoutes);
app.use('/api/game-identity', apiRateLimiter, gameIdentityRoutes);
app.use('/api/health', healthRoutes);

app.use(errorHandler);

setupSocketHandlers(io);

const start = async () => {
    try {
        await connectDB();
        httpServer.listen(config.port, () => {
            logger.info('SERVER', `Server running on port ${config.port}`, {
                environment: isProduction() ? 'production' : 'development'
            });
        });
    } catch (error) {
        logger.error('SERVER', 'Failed to start server', { error: error.message });
        process.exit(1);
    }
};

process.on('uncaughtException', (error) => {
    logger.error('FATAL', 'Uncaught exception', {
        error: error.message,
        stack: isProduction() ? undefined : error.stack
    });
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('FATAL', 'Unhandled rejection', { reason: String(reason) });
});

start();
