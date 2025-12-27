import express from 'express';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.post('/sync', authMiddleware, async (req, res) => {
    try {
        const { uid, email, name, picture } = req.user;

        const user = await User.findOneAndUpdate(
            { firebaseUid: uid },
            {
                firebaseUid: uid,
                email: email || '',
                displayName: name || '',
                photoURL: picture || ''
            },
            { upsert: true, new: true }
        );

        res.json({ user });
    } catch (error) {
        console.error('User sync error:', error);
        res.status(500).json({ error: 'Failed to sync user' });
    }
});

router.get('/me', authMiddleware, async (req, res) => {
    try {
        const user = await User.findOne({ firebaseUid: req.user.uid });

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ user });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user' });
    }
});

export default router;
