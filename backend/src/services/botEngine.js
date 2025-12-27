import GameIdentity from '../models/GameIdentity.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import Community from '../models/Community.js';

const BOT_USERNAME = 'GameBot';
const COMMANDS = ['/stats', '/top', '/rankings'];

export function parseCommand(message) {
    if (!message || !message.startsWith('/')) return null;

    const parts = message.trim().split(/\s+/);
    const command = parts[0].toLowerCase();

    if (!COMMANDS.includes(command)) return null;

    return {
        command,
        args: parts.slice(1)
    };
}

export async function executeCommand(command, args, communityId, userId) {
    const community = await Community.findById(communityId);
    if (!community) {
        return { error: 'Squad not found' };
    }

    if (community.type !== 'game') {
        return { error: 'Bot commands are only available in game-specific squads' };
    }

    const membership = await Membership.findOne({ userId, communityId });
    if (!membership) {
        return { error: 'Only squad members can use bot commands' };
    }

    switch (command) {
        case '/stats':
            return handleStatsCommand(args, communityId);
        case '/top':
            return handleTopCommand(communityId, community.gameId);
        case '/rankings':
            return handleRankingsCommand(communityId, community.gameId);
        default:
            return { error: 'Unknown command' };
    }
}

async function handleStatsCommand(args, communityId) {
    if (args.length === 0) {
        return { response: '❌ Usage: /stats @username' };
    }

    let targetUsername = args[0];
    if (targetUsername.startsWith('@')) {
        targetUsername = targetUsername.substring(1);
    }

    const targetUser = await User.findOne({
        username: { $regex: new RegExp(`^${targetUsername}$`, 'i') }
    });

    if (!targetUser) {
        return { response: `❌ User @${targetUsername} not found` };
    }

    const targetMembership = await Membership.findOne({
        userId: targetUser.firebaseUid,
        communityId
    });

    if (!targetMembership) {
        return { response: `❌ @${targetUsername} is not a member of this squad` };
    }

    if (targetMembership.preferences?.showStatsToSquad === false) {
        return { response: `🔒 @${targetUsername} has hidden their stats` };
    }

    const identity = await GameIdentity.findOne({
        userId: targetUser.firebaseUid,
        communityId
    });

    if (!identity) {
        return { response: `❌ @${targetUsername} hasn't linked their game account yet` };
    }

    const stats = identity.stats || {};
    const gameId = identity.gameId;

    let response = `📊 **Stats for @${targetUsername}** (${identity.gamePlayerName})\n`;

    if (gameId === 'lol') {
        const solo = stats.soloRank;
        if (solo) {
            response += `🏆 Rank: ${solo.tier} ${solo.division} (${solo.lp} LP)\n`;
            response += `📈 Win Rate: ${solo.winRate}% (${solo.wins}W/${solo.losses}L)\n`;
        } else {
            response += `🏆 Rank: Unranked\n`;
        }
        response += `⭐ Level: ${stats.summonerLevel || 0}`;
    } else if (gameId === 'tft') {
        const ranked = stats.ranked;
        if (ranked) {
            response += `🏆 Rank: ${ranked.tier} ${ranked.division} (${ranked.lp} LP)\n`;
            response += `🥇 Wins: ${ranked.wins} | Games: ${ranked.gamesPlayed}`;
        } else {
            response += `🏆 Rank: Unranked`;
        }
    } else if (gameId === 'pubg') {
        const squad = stats.squad || {};
        response += `💀 Kills: ${squad.kills || 0}\n`;
        response += `🏆 Wins: ${squad.wins || 0}\n`;
        response += `🎮 Rounds: ${squad.roundsPlayed || 0}`;
    }

    return { response };
}

async function handleTopCommand(communityId, gameId) {
    const memberships = await Membership.find({ communityId }).lean();
    const visibleUserIds = memberships
        .filter(m => m.preferences?.showStatsToSquad !== false)
        .map(m => m.userId);

    const identities = await GameIdentity.find({
        communityId,
        userId: { $in: visibleUserIds }
    }).lean();

    const users = await User.find({
        firebaseUid: { $in: visibleUserIds }
    }).lean();

    if (identities.length === 0) {
        return { response: '📊 No visible stats to show. Members may have hidden their stats or not linked accounts.' };
    }

    const normalizedGameId = gameId?.toLowerCase();
    let response = '🏆 **Squad Top Performers**\n\n';

    if (normalizedGameId === 'lol') {
        const ranked = identities
            .map(i => {
                const user = users.find(u => u.firebaseUid === i.userId);
                const solo = i.stats?.soloRank;
                return {
                    username: user?.username,
                    rank: solo ? `${solo.tier} ${solo.division}` : null,
                    winRate: solo?.winRate || 0,
                    tier: solo?.tier
                };
            })
            .filter(m => m.tier);

        if (ranked.length > 0) {
            const topRank = ranked.sort((a, b) => getTierOrder(b.tier) - getTierOrder(a.tier))[0];
            response += `👑 Highest Rank: @${topRank.username} (${topRank.rank})\n`;
        }

        const byWinRate = ranked.sort((a, b) => b.winRate - a.winRate);
        if (byWinRate.length > 0 && byWinRate[0].winRate > 0) {
            response += `📈 Best Win Rate: @${byWinRate[0].username} (${byWinRate[0].winRate}%)`;
        }
    } else if (normalizedGameId === 'tft') {
        const ranked = identities
            .map(i => {
                const user = users.find(u => u.firebaseUid === i.userId);
                const r = i.stats?.ranked;
                return {
                    username: user?.username,
                    wins: r?.wins || 0,
                    tier: r?.tier
                };
            })
            .filter(m => m.tier);

        if (ranked.length > 0) {
            const topWins = ranked.sort((a, b) => b.wins - a.wins)[0];
            response += `🥇 Most Wins: @${topWins.username} (${topWins.wins} wins)`;
        }
    } else if (normalizedGameId === 'pubg') {
        const stats = identities
            .map(i => {
                const user = users.find(u => u.firebaseUid === i.userId);
                const squad = i.stats?.squad || {};
                return {
                    username: user?.username,
                    kills: squad.kills || 0,
                    wins: squad.wins || 0
                };
            })
            .filter(m => m.kills > 0 || m.wins > 0);

        if (stats.length > 0) {
            const topKiller = stats.sort((a, b) => b.kills - a.kills)[0];
            response += `💀 Top Killer: @${topKiller.username} (${topKiller.kills} kills)\n`;

            const topWinner = stats.sort((a, b) => b.wins - a.wins)[0];
            response += `🏆 Most Wins: @${topWinner.username} (${topWinner.wins} wins)`;
        }
    }

    if (response === '🏆 **Squad Top Performers**\n\n') {
        response += 'No ranked stats available yet.';
    }

    return { response };
}

async function handleRankingsCommand(communityId, gameId) {
    const memberships = await Membership.find({ communityId }).lean();
    const visibleUserIds = memberships
        .filter(m => m.preferences?.showStatsToSquad !== false)
        .map(m => m.userId);

    const identities = await GameIdentity.find({
        communityId,
        userId: { $in: visibleUserIds }
    }).lean();

    const users = await User.find({
        firebaseUid: { $in: visibleUserIds }
    }).lean();

    if (identities.length === 0) {
        return { response: '📊 No visible rankings. Members may have hidden their stats or not linked accounts.' };
    }

    const normalizedGameId = gameId?.toLowerCase();
    let response = '📊 **Squad Rankings**\n\n';

    if (normalizedGameId === 'lol' || normalizedGameId === 'tft') {
        const ranked = identities
            .map(i => {
                const user = users.find(u => u.firebaseUid === i.userId);
                const r = normalizedGameId === 'lol' ? i.stats?.soloRank : i.stats?.ranked;
                return {
                    username: user?.username,
                    rank: r ? `${r.tier} ${r.division}` : 'Unranked',
                    tierOrder: r ? getTierOrder(r.tier) * 10 + getDivisionOrder(r.division) : 0
                };
            })
            .sort((a, b) => b.tierOrder - a.tierOrder);

        ranked.forEach((m, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            response += `${medal} @${m.username} - ${m.rank}\n`;
        });
    } else if (normalizedGameId === 'pubg') {
        const stats = identities
            .map(i => {
                const user = users.find(u => u.firebaseUid === i.userId);
                const squad = i.stats?.squad || {};
                return {
                    username: user?.username,
                    kills: squad.kills || 0
                };
            })
            .sort((a, b) => b.kills - a.kills);

        stats.forEach((m, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            response += `${medal} @${m.username} - ${m.kills} kills\n`;
        });
    }

    return { response };
}

function getTierOrder(tier) {
    const tiers = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
    return tiers.indexOf(tier?.toUpperCase()) + 1;
}

function getDivisionOrder(division) {
    const divisions = ['IV', 'III', 'II', 'I'];
    return divisions.indexOf(division) + 1;
}

export function createBotMessage(response, communityId) {
    return {
        text: response,
        communityId,
        username: BOT_USERNAME,
        userId: 'bot',
        isBot: true,
        timestamp: new Date()
    };
}
