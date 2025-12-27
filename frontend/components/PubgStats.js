'use client';

import { useState } from 'react';

export default function PubgStats({ communityId, user, gameId }) {
    const [playerName, setPlayerName] = useState('');
    const [platform, setPlatform] = useState('steam');
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (gameId?.toLowerCase() !== 'pubg') {
        return null;
    }

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!playerName.trim()) return;

        setLoading(true);
        setError('');
        setStats(null);

        try {
            const token = await user.getIdToken();
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/pubg/player/${encodeURIComponent(playerName)}?platform=${platform}&communityId=${communityId}`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );

            const data = await res.json();

            if (res.ok) {
                setStats(data);
            } else {
                setError(data.error || 'Player not found');
            }
        } catch (err) {
            setError('Failed to fetch stats');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ marginTop: '20px', padding: '20px', border: '1px solid #ddd', borderRadius: '8px', background: '#f8f9fa' }}>
            <h3>🎮 PUBG Player Stats</h3>

            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter PUBG player name"
                    style={{ flex: 1, minWidth: '200px', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}
                />
                <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    style={{ padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}
                >
                    <option value="steam">Steam</option>
                    <option value="kakao">Kakao</option>
                    <option value="xbox">Xbox</option>
                    <option value="psn">PlayStation</option>
                    <option value="stadia">Stadia</option>
                </select>
                <button
                    type="submit"
                    disabled={loading || !playerName.trim()}
                    style={{ padding: '10px 20px', background: '#0070f3', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                >
                    {loading ? 'Loading...' : 'Search'}
                </button>
            </form>

            {error && <p style={{ color: '#dc3545' }}>{error}</p>}

            {stats && (
                <div>
                    <div style={{ marginBottom: '15px', padding: '10px', background: '#fff', borderRadius: '5px' }}>
                        <h4 style={{ margin: '0 0 5px' }}>
                            {stats.playerName}
                            {stats.cached && <span style={{ fontSize: '12px', color: '#666', marginLeft: '10px' }}>(cached)</span>}
                        </h4>
                        <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                            Platform: {stats.platform} | Last updated: {new Date(stats.lastUpdatedAt).toLocaleString()}
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
                        <div style={{ padding: '15px', background: '#fff', borderRadius: '5px', border: '1px solid #e0e0e0' }}>
                            <h5 style={{ margin: '0 0 10px', color: '#333' }}>🎯 Squad Stats</h5>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '14px' }}>
                                <span>Wins: <strong>{stats.stats.squad.wins}</strong></span>
                                <span>Top 10s: <strong>{stats.stats.squad.top10s}</strong></span>
                                <span>Kills: <strong>{stats.stats.squad.kills}</strong></span>
                                <span>Assists: <strong>{stats.stats.squad.assists}</strong></span>
                                <span>Rounds: <strong>{stats.stats.squad.roundsPlayed}</strong></span>
                                <span>Headshots: <strong>{stats.stats.squad.headshotKills}</strong></span>
                                <span>Damage: <strong>{stats.stats.squad.damageDealt}</strong></span>
                                <span>Longest Kill: <strong>{stats.stats.squad.longestKill}m</strong></span>
                            </div>
                        </div>

                        <div style={{ padding: '15px', background: '#fff', borderRadius: '5px', border: '1px solid #e0e0e0' }}>
                            <h5 style={{ margin: '0 0 10px', color: '#333' }}>👤 Solo Stats</h5>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '14px' }}>
                                <span>Wins: <strong>{stats.stats.solo.wins}</strong></span>
                                <span>Top 10s: <strong>{stats.stats.solo.top10s}</strong></span>
                                <span>Kills: <strong>{stats.stats.solo.kills}</strong></span>
                                <span>Assists: <strong>{stats.stats.solo.assists}</strong></span>
                                <span>Rounds: <strong>{stats.stats.solo.roundsPlayed}</strong></span>
                                <span>Headshots: <strong>{stats.stats.solo.headshotKills}</strong></span>
                                <span>Damage: <strong>{stats.stats.solo.damageDealt}</strong></span>
                                <span>Longest Kill: <strong>{stats.stats.solo.longestKill}m</strong></span>
                            </div>
                        </div>
                    </div>

                    {stats.recentMatches && stats.recentMatches.length > 0 && (
                        <div style={{ marginTop: '15px' }}>
                            <h5>Recent Matches</h5>
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                {stats.recentMatches.map((match, i) => (
                                    <li key={match.id || i} style={{ padding: '8px', background: '#fff', marginBottom: '5px', borderRadius: '5px', fontSize: '14px' }}>
                                        {match.gameMode} on {match.mapName} ({Math.round(match.duration / 60)}min)
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
