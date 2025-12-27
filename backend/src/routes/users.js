import express from 'express';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.patch('/profile', authMiddleware, async (req, res) => {
    try {
        const { username, nickname } = req.body;
        const userId = req.user.uid;

        const user = await User.findOne({ firebaseUid: userId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (username) {
            const usernameClean = username.toLowerCase().trim();

            if (usernameClean.length < 3 || usernameClean.length > 20) {
                return res.status(400).json({ error: 'Username must be 3-20 characters' });
            }

            if (!/^[a-z0-9_]+$/.test(usernameClean)) {
                return res.status(400).json({ error: 'Username can only contain letters, numbers, and underscores' });
            }

            const existing = await User.findOne({ username: usernameClean, firebaseUid: { $ne: userId } });
            if (existing) {
                return res.status(400).json({ error: 'Username already taken' });
            }

            user.username = usernameClean;
        }

        if (nickname !== undefined) {
            user.nickname = nickname.slice(0, 50);
        }

        await user.save();
        res.json({ user });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const user = await User.findOne({ firebaseUid: req.user.uid });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

router.get('/search', authMiddleware, async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.length < 1) {
            return res.json({ users: [] });
        }

        const searchQuery = q.toLowerCase().trim();

        const users = await User.find({
            username: { $regex: `^${searchQuery}`, $options: 'i' },
            firebaseUid: { $ne: req.user.uid }
        })
            .select('username nickname firebaseUid')
            .limit(5)
            .lean();

        res.json({ users });
    } catch (error) {
        console.error('Search users error:', error);
        res.status(500).json({ error: 'Failed to search users' });
    }
});

router.get('/check-username/:username', authMiddleware, async (req, res) => {
    try {
        const username = req.params.username.toLowerCase().trim();
        const existing = await User.findOne({ username });
        res.json({ available: !existing });
    } catch (error) {
        res.status(500).json({ error: 'Failed to check username' });
    }
});

export default router;
