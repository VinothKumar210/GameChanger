import express from 'express';
import { fetchPubgPlayer, fetchPubgPlayerStats, fetchPubgMatch } from '../services/pubgApi.js';
import { cacheGet, cacheSet } from '../config/cache.js';
import PubgPlayer from '../models/PubgPlayer.js';
import Membership from '../models/Membership.js';
import Community from '../models/Community.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

const CACHE_TTL = 300;

router.get('/player/:playerName', authMiddleware, async (req, res) => {
    try {
        const { playerName } = req.params;
        const { platform = 'steam', communityId } = req.query;

        if (communityId) {
            const membership = await Membership.findOne({
                userId: req.user.uid,
                communityId
            });

            if (!membership) {
                return res.status(403).json({ error: 'Not a member of this squad' });
            }

            const community = await Community.findById(communityId);
            if (!community || community.gameId.toLowerCase() !== 'pubg') {
                return res.status(400).json({ error: 'This squad is not linked to PUBG' });
            }
        }

        const cacheKey = `pubg:player:${platform}:${playerName.toLowerCase()}`;

        const cached = await cacheGet(cacheKey);
        if (cached) {
            return res.json({ ...cached, cached: true });
        }

        const player = await fetchPubgPlayer(playerName, platform);

        if (!player) {
            return res.status(404).json({ error: 'Player not found' });
        }

        const stats = await fetchPubgPlayerStats(player.id, platform);

        const recentMatches = [];
        for (const matchId of player.matchIds.slice(0, 3)) {
            const match = await fetchPubgMatch(matchId, platform);
            if (match) {
                recentMatches.push(match);
            }
        }

        const playerData = {
            pubgAccountId: player.id,
            playerName: player.name,
            platform: player.platform,
            stats: stats || { squad: {}, solo: {} },
            recentMatches,
            lastUpdatedAt: new Date()
        };

        await PubgPlayer.findOneAndUpdate(
            { pubgAccountId: player.id },
            playerData,
            { upsert: true, new: true }
        );

        await cacheSet(cacheKey, playerData, CACHE_TTL);

        res.json({ ...playerData, cached: false });
    } catch (error) {
        console.error('Get PUBG player error:', error);
        res.status(500).json({ error: 'Failed to fetch player data' });
    }
});

router.get('/community/:communityId/stats', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;

        const membership = await Membership.findOne({
            userId: req.user.uid,
            communityId
        });

        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this squad' });
        }

        const community = await Community.findById(communityId);
        if (!community) {
            return res.status(404).json({ error: 'Squad not found' });
        }

        if (community.gameId.toLowerCase() !== 'pubg') {
            return res.status(400).json({ error: 'This squad is not linked to PUBG' });
        }

        res.json({
            communityId,
            gameId: community.gameId,
            message: 'Link your PUBG account to see stats'
        });
    } catch (error) {
        console.error('Get community stats error:', error);
        res.status(500).json({ error: 'Failed to fetch squad stats' });
    }
});

export default router;
