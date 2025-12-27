import { vi } from 'vitest';

export const mockRiotResponses = {
    validAccount: {
        puuid: 'mock-puuid-12345',
        gameName: 'TestPlayer',
        tagLine: 'NA1'
    },

    validSummoner: {
        id: 'mock-summoner-id',
        accountId: 'mock-account-id',
        puuid: 'mock-puuid-12345',
        name: 'TestPlayer',
        profileIconId: 1,
        summonerLevel: 150
    },

    rankedStats: [
        {
            queueType: 'RANKED_SOLO_5x5',
            tier: 'GOLD',
            rank: 'II',
            leaguePoints: 75,
            wins: 50,
            losses: 45
        }
    ],

    tftRankedStats: [
        {
            queueType: 'RANKED_TFT',
            tier: 'PLATINUM',
            rank: 'IV',
            leaguePoints: 25,
            wins: 30,
            losses: 25
        }
    ],

    notFound: null,

    rateLimited: {
        status: 429,
        headers: {
            'retry-after': '60'
        }
    }
};

export function createMockFetch(responseMap = {}) {
    return vi.fn().mockImplementation(async (url) => {
        const urlStr = url.toString();

        if (responseMap.forceFail) {
            throw new Error('Network error');
        }

        if (responseMap.rateLimit) {
            return {
                ok: false,
                status: 429,
                headers: { get: (key) => key === 'retry-after' ? '60' : null },
                json: async () => ({ status: { message: 'Rate limit exceeded' } })
            };
        }

        if (urlStr.includes('/riot/account/v1/accounts/by-riot-id')) {
            return {
                ok: true,
                status: 200,
                json: async () => responseMap.account || mockRiotResponses.validAccount
            };
        }

        if (urlStr.includes('/lol/summoner/v4/summoners/by-puuid')) {
            return {
                ok: true,
                status: 200,
                json: async () => responseMap.summoner || mockRiotResponses.validSummoner
            };
        }

        if (urlStr.includes('/lol/league/v4/entries/by-summoner')) {
            return {
                ok: true,
                status: 200,
                json: async () => responseMap.ranked || mockRiotResponses.rankedStats
            };
        }

        if (urlStr.includes('/tft/league/v1/entries/by-summoner')) {
            return {
                ok: true,
                status: 200,
                json: async () => responseMap.tftRanked || mockRiotResponses.tftRankedStats
            };
        }

        return {
            ok: false,
            status: 404,
            json: async () => ({ status: { message: 'Not found' } })
        };
    });
}

export function mockRiotApi(responseMap = {}) {
    const originalFetch = global.fetch;
    global.fetch = createMockFetch(responseMap);

    return () => {
        global.fetch = originalFetch;
    };
}
