import express from 'express';
import Message from '../models/Message.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import ReadState from '../models/ReadState.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.get('/:communityId', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const { before, limit = 50 } = req.query;

        const membership = await Membership.findOne({
            userId: req.user.uid,
            communityId
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this squad' });
        }

        const query = { communityId };
        if (before) {
            query.createdAt = { $lt: new Date(before) };
        }

        const messages = await Message.find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .lean();

        const authorIds = [...new Set(messages.map(m => m.authorId))];
        const users = await User.find({ firebaseUid: { $in: authorIds } }).lean();

        const messagesWithAuthors = messages.map(m => {
            const author = users.find(u => u.firebaseUid === m.authorId);
            return {
                ...m,
                authorUsername: author?.username || 'Unknown',
                authorNickname: author?.nickname || null
            };
        });

        await ReadState.findOneAndUpdate(
            { userId: req.user.uid, communityId },
            { lastReadAt: new Date() },
            { upsert: true }
        );

        res.json({ messages: messagesWithAuthors.reverse() });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: 'Failed to get messages' });
    }
});

router.get('/:communityId/unread', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;

        const membership = await Membership.findOne({
            userId: req.user.uid,
            communityId
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this squad' });
        }

        const readState = await ReadState.findOne({
            userId: req.user.uid,
            communityId
        });

        const lastReadAt = readState?.lastReadAt || new Date(0);

        const unreadCount = await Message.countDocuments({
            communityId,
            createdAt: { $gt: lastReadAt },
            authorId: { $ne: req.user.uid }
        });

        res.json({ unreadCount });
    } catch (error) {
        res.status(500).json({ error: 'Failed to get unread count' });
    }
});

export default router;
