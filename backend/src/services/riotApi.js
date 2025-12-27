const RIOT_API_BASE = 'https://americas.api.riotgames.com';
const LOL_API_BASE = 'https://na1.api.riotgames.com';
const TFT_API_BASE = 'https://na1.api.riotgames.com';

function getApiKey() {
    const apiKey = process.env.RIOT_API_KEY;
    if (!apiKey) {
        throw new Error('RIOT_API_KEY not configured');
    }
    return apiKey;
}

function getRegionalEndpoint(region) {
    const regionMap = {
        'na': 'americas',
        'br': 'americas',
        'lan': 'americas',
        'las': 'americas',
        'oce': 'americas',
        'euw': 'europe',
        'eune': 'europe',
        'tr': 'europe',
        'ru': 'europe',
        'kr': 'asia',
        'jp': 'asia'
    };
    return regionMap[region.toLowerCase()] || 'americas';
}

function getPlatformEndpoint(region) {
    const platformMap = {
        'na': 'na1',
        'br': 'br1',
        'lan': 'la1',
        'las': 'la2',
        'oce': 'oc1',
        'euw': 'euw1',
        'eune': 'eun1',
        'tr': 'tr1',
        'ru': 'ru',
        'kr': 'kr',
        'jp': 'jp1'
    };
    return platformMap[region.toLowerCase()] || 'na1';
}

export async function getAccountByRiotId(gameName, tagLine, region = 'na') {
    const apiKey = getApiKey();
    const regionalEndpoint = getRegionalEndpoint(region);

    const url = `https://${regionalEndpoint}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;

    const response = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        if (response.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        return null;
    }

    const data = await response.json();
    return {
        puuid: data.puuid,
        gameName: data.gameName,
        tagLine: data.tagLine
    };
}

export async function getLoLSummonerByPuuid(puuid, region = 'na') {
    const apiKey = getApiKey();
    const platform = getPlatformEndpoint(region);

    const url = `https://${platform}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`;

    const response = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        if (response.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        return null;
    }

    const data = await response.json();
    return {
        id: data.id,
        accountId: data.accountId,
        puuid: data.puuid,
        profileIconId: data.profileIconId,
        summonerLevel: data.summonerLevel,
        name: data.name
    };
}

export async function getLoLRankedStats(summonerId, region = 'na') {
    const apiKey = getApiKey();
    const platform = getPlatformEndpoint(region);

    const url = `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-summoner/${summonerId}`;

    const response = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey }
    });

    if (!response.ok) {
        if (response.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        return { soloRank: null, flexRank: null };
    }

    const entries = await response.json();

    let soloRank = null;
    let flexRank = null;

    for (const entry of entries) {
        const rankData = {
            tier: entry.tier,
            division: entry.rank,
            lp: entry.leaguePoints,
            wins: entry.wins,
            losses: entry.losses,
            winRate: Math.round((entry.wins / (entry.wins + entry.losses)) * 100)
        };

        if (entry.queueType === 'RANKED_SOLO_5x5') {
            soloRank = rankData;
        } else if (entry.queueType === 'RANKED_FLEX_SR') {
            flexRank = rankData;
        }
    }

    return { soloRank, flexRank };
}

export async function getTFTSummonerByPuuid(puuid, region = 'na') {
    const apiKey = getApiKey();
    const platform = getPlatformEndpoint(region);

    const url = `https://${platform}.api.riotgames.com/tft/summoner/v1/summoners/by-puuid/${puuid}`;

    const response = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        if (response.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        return null;
    }

    const data = await response.json();
    return {
        id: data.id,
        puuid: data.puuid,
        profileIconId: data.profileIconId,
        summonerLevel: data.summonerLevel,
        name: data.name
    };
}

export async function getTFTRankedStats(summonerId, region = 'na') {
    const apiKey = getApiKey();
    const platform = getPlatformEndpoint(region);

    const url = `https://${platform}.api.riotgames.com/tft/league/v1/entries/by-summoner/${summonerId}`;

    const response = await fetch(url, {
        headers: { 'X-Riot-Token': apiKey }
    });

    if (!response.ok) {
        if (response.status === 429) {
            throw new Error('RATE_LIMIT');
        }
        return null;
    }

    const entries = await response.json();

    if (entries.length === 0) {
        return null;
    }

    const entry = entries[0];
    const gamesPlayed = entry.wins + entry.losses;

    return {
        tier: entry.tier,
        division: entry.rank,
        lp: entry.leaguePoints,
        wins: entry.wins,
        losses: entry.losses,
        gamesPlayed,
        winRate: gamesPlayed > 0 ? Math.round((entry.wins / gamesPlayed) * 100) : 0
    };
}

export async function verifyLoLPlayer(gameName, tagLine, region = 'na') {
    const account = await getAccountByRiotId(gameName, tagLine, region);
    if (!account) {
        return null;
    }

    const summoner = await getLoLSummonerByPuuid(account.puuid, region);
    if (!summoner) {
        return null;
    }

    const ranked = await getLoLRankedStats(summoner.id, region);

    return {
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
        summonerId: summoner.id,
        summonerLevel: summoner.summonerLevel,
        profileIconId: summoner.profileIconId,
        region,
        stats: {
            soloRank: ranked.soloRank,
            flexRank: ranked.flexRank
        }
    };
}

export async function verifyTFTPlayer(gameName, tagLine, region = 'na') {
    const account = await getAccountByRiotId(gameName, tagLine, region);
    if (!account) {
        return null;
    }

    const summoner = await getTFTSummonerByPuuid(account.puuid, region);
    if (!summoner) {
        return null;
    }

    const ranked = await getTFTRankedStats(summoner.id, region);

    return {
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
        summonerId: summoner.id,
        summonerLevel: summoner.summonerLevel,
        profileIconId: summoner.profileIconId,
        region,
        stats: {
            ranked: ranked
        }
    };
}

export async function fetchLoLStatsByPuuid(puuid, region = 'na') {
    const summoner = await getLoLSummonerByPuuid(puuid, region);
    if (!summoner) {
        return null;
    }

    const ranked = await getLoLRankedStats(summoner.id, region);

    return {
        summonerId: summoner.id,
        summonerLevel: summoner.summonerLevel,
        profileIconId: summoner.profileIconId,
        soloRank: ranked.soloRank,
        flexRank: ranked.flexRank
    };
}

export async function fetchTFTStatsByPuuid(puuid, region = 'na') {
    const summoner = await getTFTSummonerByPuuid(puuid, region);
    if (!summoner) {
        return null;
    }

    const ranked = await getTFTRankedStats(summoner.id, region);

    return {
        summonerId: summoner.id,
        summonerLevel: summoner.summonerLevel,
        profileIconId: summoner.profileIconId,
        ranked: ranked
    };
}

export function getRankValue(tier, division) {
    const tiers = {
        'IRON': 0, 'BRONZE': 4, 'SILVER': 8, 'GOLD': 12,
        'PLATINUM': 16, 'EMERALD': 20, 'DIAMOND': 24,
        'MASTER': 28, 'GRANDMASTER': 29, 'CHALLENGER': 30
    };
    const divisions = { 'IV': 0, 'III': 1, 'II': 2, 'I': 3 };

    if (!tier) return 0;
    return (tiers[tier] || 0) + (divisions[division] || 0);
}

export function formatRank(tier, division, lp) {
    if (!tier) return 'Unranked';
    if (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier)) {
        return `${tier} ${lp} LP`;
    }
    return `${tier} ${division} (${lp} LP)`;
}
