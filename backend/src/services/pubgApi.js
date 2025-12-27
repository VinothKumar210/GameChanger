const PUBG_API_BASE = 'https://api.pubg.com';

export async function fetchPubgPlayerById(accountId) {
    const apiKey = process.env.PUBG_API_KEY;

    if (!apiKey) {
        throw new Error('PUBG API key not configured');
    }

    const formattedId = accountId.startsWith('account.') ? accountId : `account.${accountId}`;

    const response = await fetch(`${PUBG_API_BASE}/shards/steam/players/${formattedId}`, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/vnd.api+json'
        }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        return null;
    }

    const data = await response.json();

    if (!data.data) {
        return null;
    }

    const player = data.data;
    return {
        id: player.id,
        name: player.attributes.name,
        platform: player.attributes.shardId
    };
}

export async function fetchPubgPlayer(playerName, platform = 'steam') {
    const apiKey = process.env.PUBG_API_KEY;

    if (!apiKey) {
        throw new Error('PUBG API key not configured');
    }

    const response = await fetch(`${PUBG_API_BASE}/shards/${platform}/players?filter[playerNames]=${encodeURIComponent(playerName)}`, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/vnd.api+json'
        }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        const errorText = await response.text();
        throw new Error(`PUBG API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    if (!data.data || data.data.length === 0) {
        return null;
    }

    const player = data.data[0];
    return {
        id: player.id,
        name: player.attributes.name,
        platform: player.attributes.shardId,
        matchIds: player.relationships?.matches?.data?.slice(0, 5).map(m => m.id) || []
    };
}

export async function fetchPubgPlayerStats(accountId, platform = 'steam') {
    const apiKey = process.env.PUBG_API_KEY;

    if (!apiKey) {
        throw new Error('PUBG API key not configured');
    }

    const response = await fetch(`${PUBG_API_BASE}/shards/${platform}/players/${accountId}/seasons/lifetime`, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/vnd.api+json'
        }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        const errorText = await response.text();
        throw new Error(`PUBG API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const attributes = data.data?.attributes?.gameModeStats;

    if (!attributes) {
        return null;
    }

    const squad = attributes['squad-fpp'] || attributes['squad'] || {};
    const solo = attributes['solo-fpp'] || attributes['solo'] || {};

    return {
        squad: {
            wins: squad.wins || 0,
            top10s: squad.top10s || 0,
            kills: squad.kills || 0,
            assists: squad.assists || 0,
            roundsPlayed: squad.roundsPlayed || 0,
            headshotKills: squad.headshotKills || 0,
            damageDealt: Math.round(squad.damageDealt || 0),
            longestKill: Math.round(squad.longestKill || 0)
        },
        solo: {
            wins: solo.wins || 0,
            top10s: solo.top10s || 0,
            kills: solo.kills || 0,
            assists: solo.assists || 0,
            roundsPlayed: solo.roundsPlayed || 0,
            headshotKills: solo.headshotKills || 0,
            damageDealt: Math.round(solo.damageDealt || 0),
            longestKill: Math.round(solo.longestKill || 0)
        }
    };
}

export async function fetchPubgMatch(matchId, platform = 'steam') {
    const apiKey = process.env.PUBG_API_KEY;

    if (!apiKey) {
        throw new Error('PUBG API key not configured');
    }

    const response = await fetch(`${PUBG_API_BASE}/shards/${platform}/matches/${matchId}`, {
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/vnd.api+json'
        }
    });

    if (!response.ok) {
        if (response.status === 404) {
            return null;
        }
        return null;
    }

    const data = await response.json();
    const attributes = data.data?.attributes;

    if (!attributes) {
        return null;
    }

    return {
        id: data.data.id,
        gameMode: attributes.gameMode,
        mapName: attributes.mapName,
        duration: attributes.duration,
        createdAt: attributes.createdAt
    };
}
