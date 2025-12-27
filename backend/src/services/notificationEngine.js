import Notification from '../models/Notification.js';
import Membership from '../models/Membership.js';
import { cacheGet, cacheSet } from '../config/cache.js';

const DEDUPE_WINDOW_SECONDS = 86400;

async function isDuplicate(dedupeKey) {
    if (!dedupeKey) return false;

    const cacheKey = `notif:dedupe:${dedupeKey}`;
    const exists = await cacheGet(cacheKey);

    if (exists) return true;

    await cacheSet(cacheKey, { created: Date.now() }, DEDUPE_WINDOW_SECONDS);
    return false;
}

async function notifySquadMembers(communityId, excludeUserId, notificationData, notificationType) {
    const members = await Membership.find({ communityId }).lean();

    const recipients = members
        .filter(m => m.userId !== excludeUserId)
        .filter(m => {
            const prefs = m.preferences || {};

            if (notificationType === 'stat' && prefs.notifyStatChanges === false) {
                return false;
            }
            if (notificationType === 'activity' && prefs.notifySquadActivity === false) {
                return false;
            }
            return true;
        })
        .map(m => m.userId);

    const notifications = recipients.map(userId => ({
        ...notificationData,
        userId
    }));

    if (notifications.length > 0) {
        await Notification.insertMany(notifications);
    }

    return notifications.length;
}

export async function notifyNewTopPerformer(communityId, communityName, gameId, category, username, value) {
    const dedupeKey = `top_performer:${communityId}:${category}:${username}`;

    if (await isDuplicate(dedupeKey)) {
        return 0;
    }

    const categoryLabels = {
        highestRank: 'Highest Rank',
        mostWins: 'Most Wins',
        bestWinRate: 'Best Win Rate',
        topKiller: 'Top Killer',
        bestKD: 'Best K/D'
    };

    const label = categoryLabels[category] || category;

    return notifySquadMembers(communityId, null, {
        type: 'new_top_performer',
        message: `🏆 @${username} is now the ${label} in ${communityName}!`,
        reason: `Achieved ${label} with ${value}`,
        data: {
            communityId,
            communityName,
            gameId,
            category,
            playerName: username,
            newValue: value
        },
        dedupeKey
    }, 'stat');
}

export async function notifyRankChange(communityId, communityName, gameId, username, userId, oldRank, newRank, direction) {
    const dedupeKey = `rank_change:${communityId}:${userId}:${newRank}`;

    if (await isDuplicate(dedupeKey)) {
        return 0;
    }

    const emoji = direction === 'up' ? '📈' : '📉';
    const verb = direction === 'up' ? 'promoted' : 'moved';

    return notifySquadMembers(communityId, userId, {
        type: 'rank_change',
        message: `${emoji} @${username} ${verb} to ${newRank} in ${communityName}!`,
        reason: `Rank changed from ${oldRank || 'Unranked'} to ${newRank}`,
        data: {
            communityId,
            communityName,
            gameId,
            playerName: username,
            oldValue: oldRank,
            newValue: newRank
        },
        dedupeKey
    }, 'stat');
}

export async function notifyMemberJoined(communityId, communityName, gameId, username, gamePlayerName) {
    const dedupeKey = `member_joined:${communityId}:${username}`;

    if (await isDuplicate(dedupeKey)) {
        return 0;
    }

    return notifySquadMembers(communityId, null, {
        type: 'member_joined',
        message: `🎮 @${username} linked their account (${gamePlayerName}) in ${communityName}`,
        reason: 'New game identity verified',
        data: {
            communityId,
            communityName,
            gameId,
            playerName: username
        },
        dedupeKey
    }, 'activity');
}

export async function notifyLeaderChange(communityId, communityName, oldLeaderUsername, newLeaderUsername, newLeaderUserId) {
    const dedupeKey = `leader_change:${communityId}:${newLeaderUsername}`;

    if (await isDuplicate(dedupeKey)) {
        return 0;
    }

    return notifySquadMembers(communityId, newLeaderUserId, {
        type: 'leader_change',
        message: `👑 @${newLeaderUsername} is now the leader of ${communityName}`,
        reason: `Leadership transferred from @${oldLeaderUsername}`,
        data: {
            communityId,
            communityName,
            fromUsername: oldLeaderUsername,
            toUsername: newLeaderUsername
        },
        dedupeKey
    }, 'activity');
}

export function detectRankChange(oldStats, newStats, gameId) {
    if (!newStats) return null;

    let oldTier = null;
    let newTier = null;

    if (gameId === 'lol') {
        oldTier = oldStats?.soloRank?.tier;
        newTier = newStats?.soloRank?.tier;
    } else if (gameId === 'tft') {
        oldTier = oldStats?.ranked?.tier;
        newTier = newStats?.ranked?.tier;
    }

    if (!newTier || oldTier === newTier) return null;

    const tierOrder = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
    const oldIndex = tierOrder.indexOf(oldTier);
    const newIndex = tierOrder.indexOf(newTier);

    if (oldIndex === -1 && newIndex >= 0) {
        return { oldRank: null, newRank: newTier, direction: 'up' };
    }

    if (newIndex > oldIndex) {
        return { oldRank: oldTier, newRank: newTier, direction: 'up' };
    } else if (newIndex < oldIndex) {
        return { oldRank: oldTier, newRank: newTier, direction: 'down' };
    }

    return null;
}
