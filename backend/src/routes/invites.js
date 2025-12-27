import express from 'express';
import Invite from '../models/Invite.js';
import Notification from '../models/Notification.js';
import Membership from '../models/Membership.js';
import Community from '../models/Community.js';
import User from '../models/User.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
    try {
        const invites = await Invite.find({
            toUserId: req.user.uid,
            status: 'pending'
        }).sort({ createdAt: -1 }).lean();

        const communityIds = invites.map(i => i.communityId);
        const fromUserIds = invites.map(i => i.fromUserId);

        const communities = await Community.find({ _id: { $in: communityIds } }).lean();
        const users = await User.find({ firebaseUid: { $in: fromUserIds } }).lean();

        const invitesWithDetails = invites.map(invite => {
            const community = communities.find(c => c._id.toString() === invite.communityId.toString());
            const fromUser = users.find(u => u.firebaseUid === invite.fromUserId);
            return {
                ...invite,
                communityName: community?.name || 'Unknown Squad',
                gameId: community?.gameId,
                fromUsername: fromUser?.username || 'Unknown'
            };
        });

        res.json({ invites: invitesWithDetails });
    } catch (error) {
        console.error('Get invites error:', error);
        res.status(500).json({ error: 'Failed to get invites' });
    }
});

router.post('/:id/accept', authMiddleware, async (req, res) => {
    try {
        const invite = await Invite.findOne({
            _id: req.params.id,
            toUserId: req.user.uid,
            status: 'pending'
        });

        if (!invite) {
            return res.status(404).json({ error: 'Invite not found' });
        }

        const existingMembership = await Membership.findOne({
            userId: req.user.uid,
            communityId: invite.communityId
        });

        if (existingMembership) {
            invite.status = 'accepted';
            await invite.save();
            return res.status(400).json({ error: 'Already a member of this squad' });
        }

        await Membership.create({
            userId: req.user.uid,
            communityId: invite.communityId,
            role: 'player'
        });

        invite.status = 'accepted';
        await invite.save();

        const community = await Community.findById(invite.communityId);
        const acceptingUser = await User.findOne({ firebaseUid: req.user.uid });

        await Notification.create({
            userId: invite.fromUserId,
            type: 'invite_accepted',
            message: `${acceptingUser?.username || 'A user'} accepted your invite to ${community?.name}`,
            data: {
                communityId: invite.communityId,
                communityName: community?.name,
                toUsername: acceptingUser?.username
            }
        });

        res.json({ message: 'Invite accepted! You are now a member.' });
    } catch (error) {
        console.error('Accept invite error:', error);
        res.status(500).json({ error: 'Failed to accept invite' });
    }
});

router.post('/:id/decline', authMiddleware, async (req, res) => {
    try {
        const invite = await Invite.findOne({
            _id: req.params.id,
            toUserId: req.user.uid,
            status: 'pending'
        });

        if (!invite) {
            return res.status(404).json({ error: 'Invite not found' });
        }

        invite.status = 'declined';
        await invite.save();

        const community = await Community.findById(invite.communityId);
        const decliningUser = await User.findOne({ firebaseUid: req.user.uid });

        await Notification.create({
            userId: invite.fromUserId,
            type: 'invite_declined',
            message: `${decliningUser?.username || 'A user'} declined your invite to ${community?.name}`,
            data: {
                communityId: invite.communityId,
                communityName: community?.name,
                toUsername: decliningUser?.username
            }
        });

        res.json({ message: 'Invite declined' });
    } catch (error) {
        console.error('Decline invite error:', error);
        res.status(500).json({ error: 'Failed to decline invite' });
    }
});

export default router;
