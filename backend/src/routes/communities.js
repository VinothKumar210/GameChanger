import express from 'express';
import Community from '../models/Community.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import GameIdentity from '../models/GameIdentity.js';
import authMiddleware from '../middleware/auth.js';
import { checkMembership, requireOwner } from '../middleware/permission.js';
import { fetchPubgPlayer, fetchPubgPlayerStats } from '../services/pubgApi.js';
import { verifyLoLPlayer, verifyTFTPlayer } from '../services/riotApi.js';
import { cacheGet, cacheSet } from '../config/cache.js';

const router = express.Router();

const SUPPORTED_GAMES = ['pubg', 'lol', 'tft'];

router.post('/', authMiddleware, async (req, res) => {
    try {
        const { name, description, type, gameId, playerName, riotId, region } = req.body;
        const userId = req.user.uid;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        if (!type || !['game', 'general'].includes(type)) {
            return res.status(400).json({ error: 'Invalid squad type. Must be "game" or "general"' });
        }

        if (type === 'game') {
            if (!gameId) {
                return res.status(400).json({ error: 'Game selection is required for game-specific squads' });
            }

            const normalizedGameId = gameId.toLowerCase();

            if (!SUPPORTED_GAMES.includes(normalizedGameId)) {
                return res.status(400).json({ error: `Unsupported game. Supported: ${SUPPORTED_GAMES.join(', ')}` });
            }

            let player = null;
            let stats = null;
            let identityData = {};

            if (normalizedGameId === 'pubg') {
                if (!playerName) {
                    return res.status(400).json({ error: 'Your PUBG in-game name is required' });
                }

                const cacheKey = `pubg:player:steam:${playerName.toLowerCase()}`;
                const cached = await cacheGet(cacheKey);

                if (cached) {
                    player = cached;
                } else {
                    player = await fetchPubgPlayer(playerName, 'steam');
                    if (player) {
                        stats = await fetchPubgPlayerStats(player.id, 'steam');
                        const playerData = { ...player, stats };
                        await cacheSet(cacheKey, playerData, 300);
                    }
                }

                if (!player) {
                    return res.status(400).json({ error: 'Could not find PUBG player. Check the in-game name and try again.' });
                }

                identityData = {
                    gameAccountId: player.id,
                    gamePlayerName: player.name,
                    platform: player.platform || 'steam',
                    stats: stats || { squad: {}, solo: {} }
                };

            } else if (normalizedGameId === 'lol' || normalizedGameId === 'tft') {
                if (!riotId) {
                    return res.status(400).json({ error: 'Your Riot ID (gameName#tagLine) is required' });
                }

                const riotIdParts = riotId.split('#');
                if (riotIdParts.length !== 2) {
                    return res.status(400).json({ error: 'Invalid Riot ID format. Use: gameName#tagLine' });
                }

                const [gameName, tagLine] = riotIdParts;
                const playerRegion = region || 'na';

                const cacheKey = `riot:${normalizedGameId}:${playerRegion}:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
                const cached = await cacheGet(cacheKey);

                if (cached) {
                    player = cached;
                } else {
                    if (normalizedGameId === 'lol') {
                        player = await verifyLoLPlayer(gameName, tagLine, playerRegion);
                    } else {
                        player = await verifyTFTPlayer(gameName, tagLine, playerRegion);
                    }

                    if (player) {
                        await cacheSet(cacheKey, player, 300);
                    }
                }

                if (!player) {
                    return res.status(400).json({ error: `Could not find ${normalizedGameId.toUpperCase()} player. Check the Riot ID and region.` });
                }

                identityData = {
                    gameAccountId: player.puuid,
                    gamePlayerName: `${player.gameName}#${player.tagLine}`,
                    puuid: player.puuid,
                    region: playerRegion,
                    platform: null,
                    stats: player.stats || {}
                };
            }

            const community = await Community.create({
                name,
                description: description || '',
                type: 'game',
                gameId,
                ownerId: userId
            });

            await Membership.create({
                userId,
                communityId: community._id,
                role: 'leader'
            });

            await GameIdentity.create({
                userId,
                communityId: community._id,
                gameId: normalizedGameId,
                gameAccountId: identityData.gameAccountId,
                gamePlayerName: identityData.gamePlayerName,
                puuid: identityData.puuid || null,
                region: identityData.region || null,
                platform: identityData.platform || null,
                verified: true,
                verifiedAt: new Date(),
                stats: identityData.stats,
                lastStatsUpdate: new Date()
            });

            res.status(201).json({
                message: 'Game squad created successfully',
                community: {
                    _id: community._id,
                    name: community.name,
                    type: community.type,
                    gameId: community.gameId,
                    inviteCode: community.inviteCode
                }
            });

        } else {
            const community = await Community.create({
                name,
                description: description || '',
                type: 'general',
                gameId: null,
                ownerId: userId
            });

            await Membership.create({
                userId,
                communityId: community._id,
                role: 'leader'
            });

            res.status(201).json({
                message: 'General squad created successfully',
                community: {
                    _id: community._id,
                    name: community.name,
                    type: community.type,
                    inviteCode: community.inviteCode
                }
            });
        }
    } catch (error) {
        console.error('Create community error:', error);
        res.status(500).json({ error: 'Failed to create community' });
    }
});

router.get('/', authMiddleware, async (req, res) => {
    try {
        const userId = req.user.uid;

        const memberships = await Membership.find({ userId }).lean();
        const communityIds = memberships.map(m => m.communityId);

        const communities = await Community.find({ _id: { $in: communityIds } }).lean();

        const communitiesWithRole = communities.map(community => {
            const membership = memberships.find(
                m => m.communityId.toString() === community._id.toString()
            );
            return {
                ...community,
                role: membership?.role
            };
        });

        res.json({ communities: communitiesWithRole });
    } catch (error) {
        console.error('List communities error:', error);
        res.status(500).json({ error: 'Failed to list communities' });
    }
});

router.get('/:id', authMiddleware, checkMembership, async (req, res) => {
    try {
        const community = await Community.findById(req.params.id).lean();

        if (!community) {
            return res.status(404).json({ error: 'Community not found' });
        }

        res.json({
            community,
            role: req.membership.role
        });
    } catch (error) {
        console.error('Get community error:', error);
        res.status(500).json({ error: 'Failed to get community' });
    }
});

router.post('/join', authMiddleware, async (req, res) => {
    try {
        const { inviteCode } = req.body;
        const userId = req.user.uid;

        if (!inviteCode) {
            return res.status(400).json({ error: 'Invite code is required' });
        }

        const community = await Community.findOne({ inviteCode: inviteCode.toUpperCase() });

        if (!community) {
            return res.status(404).json({ error: 'Invalid invite code' });
        }

        const existingMembership = await Membership.findOne({
            userId,
            communityId: community._id
        });

        if (existingMembership) {
            return res.status(400).json({ error: 'Already a member of this community' });
        }

        const membership = await Membership.create({
            userId,
            communityId: community._id,
            role: 'player'
        });

        res.status(201).json({ community, membership });
    } catch (error) {
        console.error('Join community error:', error);
        res.status(500).json({ error: 'Failed to join community' });
    }
});

router.post('/:id/invite', authMiddleware, checkMembership, async (req, res) => {
    try {
        const { username } = req.body;
        const actorRole = req.membership.role;

        if (!['leader', 'captain'].includes(actorRole)) {
            return res.status(403).json({ error: 'Only leaders and captains can invite users' });
        }

        if (!username) {
            return res.status(400).json({ error: 'Username is required' });
        }

        const targetUser = await User.findOne({ username: username.toLowerCase() });
        if (!targetUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        const existingMembership = await Membership.findOne({
            userId: targetUser.firebaseUid,
            communityId: req.params.id
        });

        if (existingMembership) {
            return res.status(400).json({ error: 'User is already a member' });
        }

        const Invite = (await import('../models/Invite.js')).default;
        const Notification = (await import('../models/Notification.js')).default;

        const existingInvite = await Invite.findOne({
            toUserId: targetUser.firebaseUid,
            communityId: req.params.id,
            status: 'pending'
        });

        if (existingInvite) {
            return res.status(400).json({ error: 'User already has a pending invite' });
        }

        const community = await Community.findById(req.params.id);
        const inviter = await User.findOne({ firebaseUid: req.user.uid });

        await Invite.create({
            fromUserId: req.user.uid,
            toUserId: targetUser.firebaseUid,
            communityId: req.params.id
        });

        await Notification.create({
            userId: targetUser.firebaseUid,
            type: 'invite_received',
            message: `${inviter?.username || 'Someone'} invited you to join ${community?.name}`,
            data: {
                communityId: req.params.id,
                communityName: community?.name,
                fromUsername: inviter?.username
            }
        });

        res.status(201).json({
            message: `Invite sent to ${username}`
        });
    } catch (error) {
        console.error('Invite user error:', error);
        res.status(500).json({ error: 'Failed to invite user' });
    }
});

router.post('/:id/leave', authMiddleware, checkMembership, async (req, res) => {
    try {
        const communityId = req.params.id;

        if (req.membership.role === 'leader') {
            const allMembers = await Membership.find({ communityId });

            if (allMembers.length === 1) {
                await Membership.deleteOne({ _id: req.membership._id });
                await Community.deleteOne({ _id: communityId });
                return res.json({ message: 'You were the only member. Squad has been disbanded.' });
            }

            const otherMembers = allMembers.filter(m => m.userId !== req.user.uid);
            let newLeader = otherMembers.find(m => m.role === 'captain');
            if (!newLeader) {
                newLeader = otherMembers[0];
            }

            newLeader.role = 'leader';
            await newLeader.save();

            await Community.updateOne({ _id: communityId }, { ownerId: newLeader.userId });

            await Membership.deleteOne({ _id: req.membership._id });

            const community = await Community.findById(communityId);
            const oldLeaderUser = await User.findOne({ firebaseUid: req.user.uid });
            const newLeaderUser = await User.findOne({ firebaseUid: newLeader.userId });

            if (oldLeaderUser && newLeaderUser && community) {
                const { notifyLeaderChange } = await import('../services/notificationEngine.js');
                await notifyLeaderChange(
                    communityId,
                    community.name,
                    oldLeaderUser.username,
                    newLeaderUser.username,
                    newLeader.userId
                );
            }

            return res.json({ message: 'Leadership transferred. You have left the squad.' });
        }

        await Membership.deleteOne({ _id: req.membership._id });

        res.json({ message: 'Left squad successfully' });
    } catch (error) {
        console.error('Leave community error:', error);
        res.status(500).json({ error: 'Failed to leave squad' });
    }
});

router.delete('/:id', authMiddleware, checkMembership, requireOwner, async (req, res) => {
    try {
        const communityId = req.params.id;

        await Membership.deleteMany({ communityId });
        await Community.deleteOne({ _id: communityId });

        res.json({ message: 'Community deleted successfully' });
    } catch (error) {
        console.error('Delete community error:', error);
        res.status(500).json({ error: 'Failed to delete community' });
    }
});

router.get('/:id/members', authMiddleware, checkMembership, async (req, res) => {
    try {
        const memberships = await Membership.find({ communityId: req.params.id }).lean();

        const userIds = memberships.map(m => m.userId);
        const users = await User.find({ firebaseUid: { $in: userIds } }).lean();

        const membersWithUserInfo = memberships.map(m => {
            const user = users.find(u => u.firebaseUid === m.userId);
            return {
                ...m,
                username: user?.username || null,
                nickname: user?.nickname || null
            };
        });

        res.json({ members: membersWithUserInfo });
    } catch (error) {
        console.error('List members error:', error);
        res.status(500).json({ error: 'Failed to list members' });
    }
});

router.patch('/:id/members/:userId', authMiddleware, checkMembership, async (req, res) => {
    try {
        const { role } = req.body;
        const targetUserId = req.params.userId;
        const actorRole = req.membership.role;

        if (!['captain', 'player'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role. Use "captain" or "player"' });
        }

        const targetMembership = await Membership.findOne({
            userId: targetUserId,
            communityId: req.params.id
        });

        if (!targetMembership) {
            return res.status(404).json({ error: 'Member not found' });
        }

        if (targetMembership.role === 'leader') {
            return res.status(400).json({ error: 'Cannot change leader role' });
        }

        if (actorRole === 'leader') {
            targetMembership.role = role;
            await targetMembership.save();
            return res.json({ membership: targetMembership });
        }

        if (actorRole === 'captain') {
            if (targetMembership.role === 'player' && role === 'captain') {
                targetMembership.role = role;
                await targetMembership.save();
                return res.json({ membership: targetMembership });
            }
            return res.status(403).json({ error: 'Captains can only promote players to captain' });
        }

        return res.status(403).json({ error: 'Insufficient permissions' });
    } catch (error) {
        console.error('Update member role error:', error);
        res.status(500).json({ error: 'Failed to update member role' });
    }
});

router.delete('/:id/members/:userId', authMiddleware, checkMembership, async (req, res) => {
    try {
        const targetUserId = req.params.userId;
        const actorRole = req.membership.role;

        const targetMembership = await Membership.findOne({
            userId: targetUserId,
            communityId: req.params.id
        });

        if (!targetMembership) {
            return res.status(404).json({ error: 'Member not found' });
        }

        if (targetMembership.role === 'leader') {
            return res.status(400).json({ error: 'Cannot remove the leader' });
        }

        if (actorRole === 'leader') {
            await Membership.deleteOne({ _id: targetMembership._id });
            return res.json({ message: 'Member removed successfully' });
        }

        if (actorRole === 'captain') {
            if (targetMembership.role === 'player') {
                await Membership.deleteOne({ _id: targetMembership._id });
                return res.json({ message: 'Member removed successfully' });
            }
            return res.status(403).json({ error: 'Captains can only remove players' });
        }

        return res.status(403).json({ error: 'Insufficient permissions' });
    } catch (error) {
        console.error('Remove member error:', error);
        res.status(500).json({ error: 'Failed to remove member' });
    }
});

router.get('/:id/preferences', authMiddleware, checkMembership, async (req, res) => {
    try {
        const preferences = req.membership.preferences || {
            showStatsToSquad: true,
            notifyStatChanges: true,
            notifySquadActivity: true
        };

        res.json({ preferences });
    } catch (error) {
        console.error('Get preferences error:', error);
        res.status(500).json({ error: 'Failed to get preferences' });
    }
});

router.put('/:id/preferences', authMiddleware, checkMembership, async (req, res) => {
    try {
        const { showStatsToSquad, notifyStatChanges, notifySquadActivity } = req.body;

        const updates = {};
        if (typeof showStatsToSquad === 'boolean') {
            updates['preferences.showStatsToSquad'] = showStatsToSquad;
        }
        if (typeof notifyStatChanges === 'boolean') {
            updates['preferences.notifyStatChanges'] = notifyStatChanges;
        }
        if (typeof notifySquadActivity === 'boolean') {
            updates['preferences.notifySquadActivity'] = notifySquadActivity;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'No valid preferences provided' });
        }

        await Membership.updateOne(
            { _id: req.membership._id },
            { $set: updates }
        );

        const updated = await Membership.findById(req.membership._id);

        res.json({
            message: 'Preferences updated',
            preferences: updated.preferences
        });
    } catch (error) {
        console.error('Update preferences error:', error);
        res.status(500).json({ error: 'Failed to update preferences' });
    }
});

export default router;
