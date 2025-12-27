import express from 'express';
import GameIdentity from '../models/GameIdentity.js';
import Membership from '../models/Membership.js';
import Community from '../models/Community.js';
import User from '../models/User.js';
import { fetchPubgPlayer, fetchPubgPlayerStats } from '../services/pubgApi.js';
import { getAccountByRiotId, getLoLSummonerByPuuid, getTFTSummonerByPuuid, getLoLRankedStats, getTFTRankedStats } from '../services/riotApi.js';
import { cacheGet, cacheSet, cacheDelete } from '../config/cache.js';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();

const RIOT_GAMES = ['lol', 'tft', 'valorant', 'lor'];
const IDENTITY_CACHE_TTL = 300;

router.post('/:communityId/link', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const { riotId, region, playerName, platform } = req.body;
        const userId = req.user.uid;

        const community = await Community.findById(communityId);
        if (!community) {
            return res.status(404).json({ error: 'Squad not found' });
        }

        if (community.type !== 'game') {
            return res.status(400).json({ error: 'Game identity linking is only available for game-specific squads' });
        }

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'You must be a squad member to link a game identity' });
        }

        const existingIdentity = await GameIdentity.findOne({ userId, communityId });
        if (existingIdentity) {
            return res.status(400).json({ error: 'You already have a linked game identity in this squad' });
        }

        const gameId = community.gameId.toLowerCase();
        let identityData = null;

        if (RIOT_GAMES.includes(gameId)) {
            if (!riotId) {
                return res.status(400).json({ error: 'Riot ID is required (format: Name#TAG)' });
            }

            const riotIdParts = riotId.split('#');
            if (riotIdParts.length !== 2) {
                return res.status(400).json({ error: 'Invalid Riot ID format. Use: Name#TAG' });
            }

            const [gameName, tagLine] = riotIdParts;
            const playerRegion = region || 'na';

            const cacheKey = `riot:account:${playerRegion}:${gameName.toLowerCase()}:${tagLine.toLowerCase()}`;
            let account = await cacheGet(cacheKey);

            if (!account) {
                account = await getAccountByRiotId(gameName, tagLine, playerRegion);
                if (account) {
                    await cacheSet(cacheKey, account, IDENTITY_CACHE_TTL);
                }
            }

            if (!account) {
                return res.status(400).json({ error: 'Could not find Riot account. Check the Riot ID and region.' });
            }

            const duplicateByPuuid = await GameIdentity.findOne({
                communityId,
                puuid: account.puuid
            });

            if (duplicateByPuuid) {
                return res.status(400).json({ error: 'This Riot account is already linked by another squad member' });
            }

            let summonerData = null;
            if (gameId === 'lol') {
                summonerData = await getLoLSummonerByPuuid(account.puuid, playerRegion);
            } else if (gameId === 'tft') {
                summonerData = await getTFTSummonerByPuuid(account.puuid, playerRegion);
            }

            identityData = {
                userId,
                communityId,
                gameId,
                gameAccountId: account.puuid,
                gamePlayerName: `${account.gameName}#${account.tagLine}`,
                puuid: account.puuid,
                region: playerRegion,
                platform: null,
                verified: true,
                verifiedAt: new Date(),
                stats: {},
                lastStatsUpdate: null
            };

        } else if (gameId === 'pubg') {
            if (!playerName) {
                return res.status(400).json({ error: 'PUBG player name is required' });
            }

            const playerPlatform = platform || 'steam';
            const cacheKey = `pubg:player:${playerPlatform}:${playerName.toLowerCase()}`;
            let player = await cacheGet(cacheKey);

            if (!player) {
                player = await fetchPubgPlayer(playerName, playerPlatform);
                if (player) {
                    await cacheSet(cacheKey, player, IDENTITY_CACHE_TTL);
                }
            }

            if (!player) {
                return res.status(400).json({ error: 'Could not find PUBG player. Check the name.' });
            }

            const duplicateByAccountId = await GameIdentity.findOne({
                communityId,
                gameAccountId: player.id
            });

            if (duplicateByAccountId) {
                return res.status(400).json({ error: 'This PUBG account is already linked by another squad member' });
            }

            identityData = {
                userId,
                communityId,
                gameId,
                gameAccountId: player.id,
                gamePlayerName: player.name,
                puuid: null,
                region: null,
                platform: playerPlatform,
                verified: true,
                verifiedAt: new Date(),
                stats: {},
                lastStatsUpdate: null
            };

        } else {
            return res.status(400).json({ error: 'Unsupported game type' });
        }

        const gameIdentity = await GameIdentity.create(identityData);

        const user = await User.findOne({ firebaseUid: userId });
        if (user) {
            const { notifyMemberJoined } = await import('../services/notificationEngine.js');
            await notifyMemberJoined(
                communityId,
                community.name,
                gameIdentity.gameId,
                user.username,
                gameIdentity.gamePlayerName
            );
        }

        res.status(201).json({
            message: 'Game identity linked successfully',
            identity: {
                gameId: gameIdentity.gameId,
                gamePlayerName: gameIdentity.gamePlayerName,
                puuid: gameIdentity.puuid,
                region: gameIdentity.region,
                verified: gameIdentity.verified,
                verifiedAt: gameIdentity.verifiedAt
            }
        });

    } catch (error) {
        console.error('Link game identity error:', error);
        res.status(500).json({ error: 'Failed to link game identity' });
    }
});

router.delete('/:communityId/unlink', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.uid;

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'Not a squad member' });
        }

        const deleted = await GameIdentity.findOneAndDelete({ userId, communityId });
        if (!deleted) {
            return res.status(404).json({ error: 'No linked game identity found' });
        }

        res.json({ message: 'Game identity unlinked successfully' });

    } catch (error) {
        console.error('Unlink game identity error:', error);
        res.status(500).json({ error: 'Failed to unlink game identity' });
    }
});

router.get('/:communityId/my-identity', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.uid;

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'Not a squad member' });
        }

        const identity = await GameIdentity.findOne({ userId, communityId });

        res.json({
            hasIdentity: !!identity,
            identity: identity ? {
                gameId: identity.gameId,
                gamePlayerName: identity.gamePlayerName,
                puuid: identity.puuid,
                region: identity.region,
                platform: identity.platform,
                verified: identity.verified,
                verifiedAt: identity.verifiedAt
            } : null
        });

    } catch (error) {
        console.error('Get game identity error:', error);
        res.status(500).json({ error: 'Failed to get game identity' });
    }
});

router.get('/:communityId/members', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.uid;

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'Not a squad member' });
        }

        const identities = await GameIdentity.find({ communityId }).lean();
        const userIds = identities.map(i => i.userId);
        const users = await User.find({ firebaseUid: { $in: userIds } }).lean();

        const members = identities.map(identity => {
            const user = users.find(u => u.firebaseUid === identity.userId);
            return {
                username: user?.username || 'Unknown',
                gamePlayerName: identity.gamePlayerName,
                puuid: identity.puuid,
                region: identity.region,
                verified: identity.verified,
                verifiedAt: identity.verifiedAt
            };
        });

        res.json({
            count: members.length,
            members
        });

    } catch (error) {
        console.error('Get squad members error:', error);
        res.status(500).json({ error: 'Failed to get squad members' });
    }
});

router.post('/:communityId/refresh-stats', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.uid;

        const community = await Community.findById(communityId);
        if (!community) {
            return res.status(404).json({ error: 'Squad not found' });
        }

        if (community.type !== 'game') {
            return res.status(400).json({ error: 'Stats refresh is only available for game-specific squads' });
        }

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'Not a squad member' });
        }

        const identity = await GameIdentity.findOne({ userId, communityId });
        if (!identity) {
            return res.status(404).json({ error: 'No linked game identity' });
        }

        const REFRESH_COOLDOWN_SECONDS = 300;
        const cooldownKey = `refresh:cooldown:${identity._id}`;

        const cooldownRemaining = await cacheGet(cooldownKey);
        if (cooldownRemaining) {
            const secondsLeft = Math.ceil((cooldownRemaining.expiresAt - Date.now()) / 1000);
            return res.status(429).json({
                error: 'Stats are still fresh. Please wait before refreshing again.',
                cooldownRemaining: secondsLeft,
                canRefreshAt: new Date(cooldownRemaining.expiresAt)
            });
        }

        const gameId = identity.gameId;
        const cacheKey = `stats:${gameId}:${identity.puuid || identity.gameAccountId}`;
        const oldStats = identity.stats;

        let stats = null;
        let cached = false;

        const { fetchLoLStatsByPuuid, fetchTFTStatsByPuuid } = await import('../services/riotApi.js');
        const { fetchPubgPlayerStats } = await import('../services/pubgApi.js');

        try {
            if (gameId === 'lol' && identity.puuid) {
                stats = await fetchLoLStatsByPuuid(identity.puuid, identity.region || 'na');
            } else if (gameId === 'tft' && identity.puuid) {
                stats = await fetchTFTStatsByPuuid(identity.puuid, identity.region || 'na');
            } else if (gameId === 'pubg') {
                stats = await fetchPubgPlayerStats(identity.gameAccountId, identity.platform || 'steam');
            }
        } catch (apiError) {
            if (apiError.message === 'RATE_LIMIT') {
                return res.status(429).json({
                    error: 'Riot API rate limit reached. Please try again in a few minutes.',
                    rateLimited: true
                });
            }
            console.error('API error:', apiError.message);
        }

        if (stats) {
            await cacheSet(cacheKey, stats, REFRESH_COOLDOWN_SECONDS);

            await cacheSet(cooldownKey, {
                expiresAt: Date.now() + (REFRESH_COOLDOWN_SECONDS * 1000)
            }, REFRESH_COOLDOWN_SECONDS);

            await GameIdentity.updateOne(
                { _id: identity._id },
                { $set: { stats: stats, lastStatsUpdate: new Date() } }
            );

            if (gameId === 'lol' || gameId === 'tft') {
                const { detectRankChange, notifyRankChange } = await import('../services/notificationEngine.js');
                const rankChange = detectRankChange(oldStats, stats, gameId);

                if (rankChange) {
                    const user = await User.findOne({ firebaseUid: userId });
                    if (user) {
                        await notifyRankChange(
                            communityId,
                            community.name,
                            gameId,
                            user.username,
                            userId,
                            rankChange.oldRank,
                            rankChange.newRank,
                            rankChange.direction
                        );
                    }
                }
            }
        }

        const updated = await GameIdentity.findById(identity._id);
        const lastUpdate = updated?.lastStatsUpdate || identity.lastStatsUpdate;
        const ageSeconds = lastUpdate ? Math.floor((Date.now() - new Date(lastUpdate).getTime()) / 1000) : null;

        await cacheDelete(`insights:${communityId}`);

        res.json({
            success: true,
            stats: updated?.stats || identity.stats,
            lastStatsUpdate: lastUpdate,
            ageSeconds,
            nextRefreshAvailable: new Date(Date.now() + (REFRESH_COOLDOWN_SECONDS * 1000)),
            cached
        });

    } catch (error) {
        console.error('Refresh stats error:', error);
        res.status(500).json({ error: 'Failed to refresh stats' });
    }
});

router.get('/:communityId/dashboard', authMiddleware, async (req, res) => {
    try {
        const { communityId } = req.params;
        const userId = req.user.uid;

        const community = await Community.findById(communityId);
        if (!community) {
            return res.status(404).json({ error: 'Squad not found' });
        }

        if (community.type !== 'game') {
            return res.status(400).json({ error: 'Stats dashboard is only available for game-specific squads' });
        }

        const membership = await Membership.findOne({ userId, communityId });
        if (!membership) {
            return res.status(403).json({ error: 'Not a squad member' });
        }

        const identities = await GameIdentity.find({ communityId }).lean();
        const userIds = identities.map(i => i.userId);
        const users = await User.find({ firebaseUid: { $in: userIds } }).lean();
        const memberships = await Membership.find({ communityId }).lean();

        const { getRankValue, formatRank } = await import('../services/riotApi.js');
        const gameId = community.gameId.toLowerCase();

        const members = identities.map(identity => {
            const user = users.find(u => u.firebaseUid === identity.userId);
            const memberMembership = memberships.find(m => m.userId === identity.userId);
            const showStats = memberMembership?.preferences?.showStatsToSquad !== false;

            const stats = identity.stats || {};

            let displayStats = {};
            let rankValue = 0;
            let rankDisplay = 'Unranked';

            if (!showStats) {
                displayStats = { hidden: true };
            } else if (gameId === 'lol') {
                const solo = stats.soloRank;
                if (solo) {
                    rankValue = getRankValue(solo.tier, solo.division);
                    rankDisplay = formatRank(solo.tier, solo.division, solo.lp);
                }
                displayStats = {
                    rank: rankDisplay,
                    wins: solo?.wins || 0,
                    losses: solo?.losses || 0,
                    winRate: solo?.winRate || 0,
                    level: stats.summonerLevel || 0
                };
            } else if (gameId === 'tft') {
                const ranked = stats.ranked;
                if (ranked) {
                    rankValue = getRankValue(ranked.tier, ranked.division);
                    rankDisplay = formatRank(ranked.tier, ranked.division, ranked.lp);
                }
                displayStats = {
                    rank: rankDisplay,
                    wins: ranked?.wins || 0,
                    gamesPlayed: ranked?.gamesPlayed || 0,
                    winRate: ranked?.winRate || 0,
                    level: stats.summonerLevel || 0
                };
            } else if (gameId === 'pubg') {
                const squad = stats.squad || {};
                displayStats = {
                    kills: squad.kills || 0,
                    wins: squad.wins || 0,
                    roundsPlayed: squad.roundsPlayed || 0,
                    kd: squad.roundsPlayed > 0 ? (squad.kills / squad.roundsPlayed).toFixed(2) : '0.00',
                    damageDealt: squad.damageDealt || 0
                };
            } else {
                displayStats = { message: 'No stats available for this game' };
            }

            return {
                username: user?.username || 'Unknown',
                gamePlayerName: identity.gamePlayerName,
                puuid: identity.puuid,
                verified: identity.verified,
                lastStatsUpdate: identity.lastStatsUpdate,
                stats: displayStats,
                rawStats: showStats ? stats : null,
                rankValue: showStats ? rankValue : 0,
                statsHidden: !showStats
            };
        });

        const insightsCacheKey = `insights:${communityId}`;
        const INSIGHTS_CACHE_TTL = 300;

        let insights = await cacheGet(insightsCacheKey);

        if (!insights) {
            const { computeInsights } = await import('../services/insightEngine.js');

            const membersForInsights = members.map(m => ({
                username: m.username,
                stats: m.rawStats
            }));

            insights = computeInsights(gameId, membersForInsights);

            if (insights.length > 0) {
                await cacheSet(insightsCacheKey, insights, INSIGHTS_CACHE_TTL);
            }
        }

        res.json({
            gameId,
            memberCount: members.length,
            members: members.map(m => ({
                username: m.username,
                gamePlayerName: m.gamePlayerName,
                verified: m.verified,
                lastStatsUpdate: m.lastStatsUpdate,
                stats: m.stats
            })),
            insights: insights || []
        });

    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Failed to load dashboard' });
    }
});

export default router;

