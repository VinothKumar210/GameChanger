const RANK_VALUES = {
    'IRON': 0, 'BRONZE': 4, 'SILVER': 8, 'GOLD': 12,
    'PLATINUM': 16, 'EMERALD': 20, 'DIAMOND': 24,
    'MASTER': 28, 'GRANDMASTER': 29, 'CHALLENGER': 30
};

const DIVISION_VALUES = { 'IV': 0, 'III': 1, 'II': 2, 'I': 3 };

function getRankValue(tier, division) {
    if (!tier) return 0;
    return (RANK_VALUES[tier] || 0) + (DIVISION_VALUES[division] || 0);
}

function formatRank(tier, division, lp) {
    if (!tier) return 'Unranked';
    if (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier)) {
        return `${tier} ${lp} LP`;
    }
    return `${tier} ${division} (${lp} LP)`;
}

export function computeLoLInsights(members) {
    const insights = [];
    const rankedMembers = members.filter(m => m.stats?.soloRank?.tier);
    const leveledMembers = members.filter(m => m.stats?.summonerLevel > 0);
    const winRateMembers = members.filter(m => m.stats?.soloRank?.winRate > 0);

    if (rankedMembers.length > 0) {
        const highest = rankedMembers.reduce((best, m) => {
            const mValue = getRankValue(m.stats.soloRank.tier, m.stats.soloRank.division);
            const bValue = getRankValue(best.stats.soloRank.tier, best.stats.soloRank.division);
            return mValue > bValue ? m : best;
        });
        insights.push({
            type: 'highestRank',
            icon: '👑',
            title: 'Highest Rank',
            username: highest.username,
            value: formatRank(highest.stats.soloRank.tier, highest.stats.soloRank.division, highest.stats.soloRank.lp),
            explanation: `${highest.username} has the highest Solo/Duo rank in the squad`
        });
    }

    if (winRateMembers.length > 0) {
        const best = winRateMembers.reduce((a, b) =>
            a.stats.soloRank.winRate > b.stats.soloRank.winRate ? a : b
        );
        if (best.stats.soloRank.winRate >= 50) {
            insights.push({
                type: 'bestWinRate',
                icon: '📈',
                title: 'Best Win Rate',
                username: best.username,
                value: `${best.stats.soloRank.winRate}%`,
                explanation: `${best.username} wins more games than anyone else in the squad`
            });
        }
    }

    if (leveledMembers.length > 0) {
        const veteran = leveledMembers.reduce((a, b) =>
            a.stats.summonerLevel > b.stats.summonerLevel ? a : b
        );
        if (veteran.stats.summonerLevel >= 100) {
            insights.push({
                type: 'mostVeteran',
                icon: '🎖️',
                title: 'Squad Veteran',
                username: veteran.username,
                value: `Level ${veteran.stats.summonerLevel}`,
                explanation: `${veteran.username} is the most experienced player (highest summoner level)`
            });
        }
    }

    if (winRateMembers.length > 1) {
        const totalWins = winRateMembers.reduce((sum, m) => sum + (m.stats.soloRank?.wins || 0), 0);
        const totalGames = winRateMembers.reduce((sum, m) =>
            sum + (m.stats.soloRank?.wins || 0) + (m.stats.soloRank?.losses || 0), 0
        );
        if (totalGames > 0) {
            const avgWinRate = Math.round((totalWins / totalGames) * 100);
            insights.push({
                type: 'squadWinRate',
                icon: '🎯',
                title: 'Squad Average',
                username: null,
                value: `${avgWinRate}% WR`,
                explanation: `Combined win rate across all ranked squad members`
            });
        }
    }

    return insights;
}

export function computeTFTInsights(members) {
    const insights = [];
    const rankedMembers = members.filter(m => m.stats?.ranked?.tier);
    const gamesMembers = members.filter(m => m.stats?.ranked?.gamesPlayed > 0);

    if (rankedMembers.length > 0) {
        const highest = rankedMembers.reduce((best, m) => {
            const mValue = getRankValue(m.stats.ranked.tier, m.stats.ranked.division);
            const bValue = getRankValue(best.stats.ranked.tier, best.stats.ranked.division);
            return mValue > bValue ? m : best;
        });
        insights.push({
            type: 'highestRank',
            icon: '👑',
            title: 'Highest Rank',
            username: highest.username,
            value: formatRank(highest.stats.ranked.tier, highest.stats.ranked.division, highest.stats.ranked.lp),
            explanation: `${highest.username} has climbed the highest in TFT ranked`
        });
    }

    if (gamesMembers.length > 0) {
        const mostGames = gamesMembers.reduce((a, b) =>
            a.stats.ranked.gamesPlayed > b.stats.ranked.gamesPlayed ? a : b
        );
        insights.push({
            type: 'mostActive',
            icon: '🔥',
            title: 'Most Active',
            username: mostGames.username,
            value: `${mostGames.stats.ranked.gamesPlayed} games`,
            explanation: `${mostGames.username} has played the most TFT games this season`
        });

        const mostWins = gamesMembers.reduce((a, b) =>
            (a.stats.ranked?.wins || 0) > (b.stats.ranked?.wins || 0) ? a : b
        );
        if (mostWins.stats.ranked?.wins > 0) {
            insights.push({
                type: 'mostWins',
                icon: '🏆',
                title: 'Most Wins',
                username: mostWins.username,
                value: `${mostWins.stats.ranked.wins} wins`,
                explanation: `${mostWins.username} has the most first-place finishes`
            });
        }
    }

    return insights;
}

export function computePUBGInsights(members) {
    const insights = [];
    const activemembers = members.filter(m => m.stats?.roundsPlayed > 0);

    if (activemembers.length === 0) return insights;

    const topKiller = activemembers.reduce((a, b) =>
        (a.stats?.kills || 0) > (b.stats?.kills || 0) ? a : b
    );
    if (topKiller.stats?.kills > 0) {
        insights.push({
            type: 'topKiller',
            icon: '💀',
            title: 'Top Killer',
            username: topKiller.username,
            value: `${topKiller.stats.kills} kills`,
            explanation: `${topKiller.username} has eliminated the most enemies`
        });
    }

    const kdMembers = activemembers.filter(m => m.stats?.roundsPlayed > 10);
    if (kdMembers.length > 0) {
        const bestKD = kdMembers.reduce((a, b) => {
            const aKD = a.stats.kills / (a.stats.roundsPlayed || 1);
            const bKD = b.stats.kills / (b.stats.roundsPlayed || 1);
            return aKD > bKD ? a : b;
        });
        const kd = (bestKD.stats.kills / (bestKD.stats.roundsPlayed || 1)).toFixed(2);
        insights.push({
            type: 'bestKD',
            icon: '🎯',
            title: 'Best K/D Ratio',
            username: bestKD.username,
            value: kd,
            explanation: `${bestKD.username} averages ${kd} kills per game - the most efficient killer`
        });
    }

    const mostWins = activemembers.reduce((a, b) =>
        (a.stats?.wins || 0) > (b.stats?.wins || 0) ? a : b
    );
    if (mostWins.stats?.wins > 0) {
        insights.push({
            type: 'mostWins',
            icon: '🏆',
            title: 'Most Chicken Dinners',
            username: mostWins.username,
            value: `${mostWins.stats.wins} wins`,
            explanation: `${mostWins.username} has won the most games - true survivor`
        });
    }

    if (activemembers.length > 1) {
        const totalKills = activemembers.reduce((sum, m) => sum + (m.stats?.kills || 0), 0);
        const totalWins = activemembers.reduce((sum, m) => sum + (m.stats?.wins || 0), 0);
        insights.push({
            type: 'squadTotals',
            icon: '📊',
            title: 'Squad Stats',
            username: null,
            value: `${totalKills} kills · ${totalWins} wins`,
            explanation: `Combined lifetime stats from all squad members`
        });
    }

    return insights;
}

export function computeInsights(gameId, members) {
    const normalizedGameId = gameId?.toLowerCase();

    switch (normalizedGameId) {
        case 'lol':
            return computeLoLInsights(members);
        case 'tft':
            return computeTFTInsights(members);
        case 'pubg':
            return computePUBGInsights(members);
        default:
            return [];
    }
}
