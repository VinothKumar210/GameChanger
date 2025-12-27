import admin from 'firebase-admin';
import Message from '../models/Message.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import ReadState from '../models/ReadState.js';
import { checkSocketRateLimit, checkConnectionFlood } from '../middleware/rateLimiter.js';
import { sanitizeMessage, isValidMongoId } from '../utils/security.js';
import { logger } from '../utils/logger.js';

export function setupSocketHandlers(io) {
    io.use(async (socket, next) => {
        try {
            const ip = socket.handshake.address || 'unknown';
            const canConnect = await checkConnectionFlood(ip);

            if (!canConnect) {
                return next(new Error('Too many connection attempts'));
            }

            const token = socket.handshake.auth.token;
            if (!token) {
                return next(new Error('Authentication required'));
            }

            const decodedToken = await admin.auth().verifyIdToken(token);
            socket.userId = decodedToken.uid;
            socket.ip = ip;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        logger.info('SOCKET', `User connected: ${socket.userId}`);

        socket.on('join_squad', async (communityId) => {
            try {
                if (!isValidMongoId(communityId)) {
                    socket.emit('error', { message: 'Invalid squad ID' });
                    return;
                }

                const membership = await Membership.findOne({
                    userId: socket.userId,
                    communityId
                });

                if (!membership) {
                    socket.emit('error', { message: 'Not a member of this squad' });
                    return;
                }

                socket.join(`squad:${communityId}`);
                logger.debug('SOCKET', `User ${socket.userId} joined squad:${communityId}`);

                await ReadState.findOneAndUpdate(
                    { userId: socket.userId, communityId },
                    { lastReadAt: new Date() },
                    { upsert: true }
                );
            } catch (error) {
                logger.error('SOCKET', 'Join squad error', { userId: socket.userId });
                socket.emit('error', { message: 'Failed to join squad room' });
            }
        });

        socket.on('leave_squad', (communityId) => {
            if (!isValidMongoId(communityId)) return;

            socket.leave(`squad:${communityId}`);
            logger.debug('SOCKET', `User ${socket.userId} left squad:${communityId}`);
        });

        socket.on('send_message', async (data) => {
            try {
                const canSend = await checkSocketRateLimit(socket.userId, 'message');
                if (!canSend) {
                    socket.emit('error', { message: 'Sending messages too fast. Please slow down.' });
                    return;
                }

                const { communityId, content } = data;

                if (!isValidMongoId(communityId)) {
                    socket.emit('error', { message: 'Invalid squad ID' });
                    return;
                }

                const sanitizedContent = sanitizeMessage(content);

                if (!sanitizedContent || !sanitizedContent.trim()) {
                    socket.emit('error', { message: 'Message cannot be empty' });
                    return;
                }

                if (sanitizedContent.length > 2000) {
                    socket.emit('error', { message: 'Message too long (max 2000 chars)' });
                    return;
                }

                const membership = await Membership.findOne({
                    userId: socket.userId,
                    communityId
                });

                if (!membership) {
                    socket.emit('error', { message: 'Not a member of this squad' });
                    return;
                }

                const user = await User.findOne({ firebaseUid: socket.userId });

                const message = await Message.create({
                    communityId,
                    authorId: socket.userId,
                    content: sanitizedContent.trim()
                });

                const messageData = {
                    _id: message._id,
                    communityId: message.communityId,
                    authorId: message.authorId,
                    authorUsername: user?.username || 'Unknown',
                    authorNickname: user?.nickname || null,
                    content: message.content,
                    createdAt: message.createdAt
                };

                io.to(`squad:${communityId}`).emit('new_message', messageData);

                const { parseCommand, executeCommand } = await import('../services/botEngine.js');
                const parsed = parseCommand(sanitizedContent.trim());

                if (parsed) {
                    const canUseBot = await checkSocketRateLimit(socket.userId, 'botCommand');
                    if (!canUseBot) {
                        const rateLimitMsg = await Message.create({
                            communityId,
                            authorId: 'bot',
                            content: '❌ Bot command rate limit exceeded. Please wait.',
                            isBot: true
                        });

                        io.to(`squad:${communityId}`).emit('new_message', {
                            _id: rateLimitMsg._id,
                            communityId: rateLimitMsg.communityId,
                            authorId: 'bot',
                            authorUsername: 'GameBot',
                            authorNickname: null,
                            content: rateLimitMsg.content,
                            createdAt: rateLimitMsg.createdAt,
                            isBot: true
                        });
                        return;
                    }

                    const result = await executeCommand(parsed.command, parsed.args, communityId, socket.userId);

                    if (result.response) {
                        const botMessage = await Message.create({
                            communityId,
                            authorId: 'bot',
                            content: result.response,
                            isBot: true
                        });

                        io.to(`squad:${communityId}`).emit('new_message', {
                            _id: botMessage._id,
                            communityId: botMessage.communityId,
                            authorId: 'bot',
                            authorUsername: 'GameBot',
                            authorNickname: null,
                            content: botMessage.content,
                            createdAt: botMessage.createdAt,
                            isBot: true
                        });
                    } else if (result.error) {
                        const errorMessage = await Message.create({
                            communityId,
                            authorId: 'bot',
                            content: `❌ ${result.error}`,
                            isBot: true
                        });

                        io.to(`squad:${communityId}`).emit('new_message', {
                            _id: errorMessage._id,
                            communityId: errorMessage.communityId,
                            authorId: 'bot',
                            authorUsername: 'GameBot',
                            authorNickname: null,
                            content: errorMessage.content,
                            createdAt: errorMessage.createdAt,
                            isBot: true
                        });
                    }
                }

            } catch (error) {
                logger.error('SOCKET', 'Send message error', { userId: socket.userId });
                socket.emit('error', { message: 'Failed to send message' });
            }
        });

        socket.on('mark_read', async (communityId) => {
            try {
                if (!isValidMongoId(communityId)) return;

                await ReadState.findOneAndUpdate(
                    { userId: socket.userId, communityId },
                    { lastReadAt: new Date() },
                    { upsert: true }
                );
            } catch (error) {
                logger.error('SOCKET', 'Mark read error', { userId: socket.userId });
            }
        });

        socket.on('disconnect', () => {
            logger.info('SOCKET', `User disconnected: ${socket.userId}`);
        });
    });
}
