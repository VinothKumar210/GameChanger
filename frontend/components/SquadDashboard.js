'use client';

import { useState, useEffect } from 'react';

const SUPPORTED_GAMES = ['pubg', 'lol', 'tft'];

export default function SquadDashboard({ communityId, user, gameId, squadType }) {
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [refreshError, setRefreshError] = useState('');
    const [cooldown, setCooldown] = useState(0);
    const [error, setError] = useState('');

    const normalizedGameId = gameId?.toLowerCase();

    if (squadType !== 'game' || !SUPPORTED_GAMES.includes(normalizedGameId)) {
        return null;
    }

    useEffect(() => {
        fetchDashboard();
    }, [communityId, user]);

    useEffect(() => {
        if (cooldown > 0) {
            const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [cooldown]);

    const fetchDashboard = async () => {
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/dashboard`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setDashboard(data);
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError('Failed to load dashboard');
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        setRefreshError('');
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/refresh-stats`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();

            if (res.status === 429) {
                if (data.cooldownRemaining) {
                    setCooldown(data.cooldownRemaining);
                    setRefreshError(`Please wait ${Math.ceil(data.cooldownRemaining / 60)} min`);
                } else if (data.rateLimited) {
                    setRefreshError('Rate limited. Try again later.');
                }
            } else if (res.ok) {
                await fetchDashboard();
                setRefreshError('');
            }
        } catch (err) {
            setRefreshError('Failed to refresh');
        } finally {
            setRefreshing(false);
        }
    };

    const getGameName = () => {
        const names = { lol: 'League of Legends', tft: 'Teamfight Tactics', pubg: 'PUBG' };
        return names[normalizedGameId] || normalizedGameId?.toUpperCase();
    };

    if (loading) {
        return <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', marginTop: '20px' }}>Loading dashboard...</div>;
    }

    if (error) {
        return <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', marginTop: '20px', color: '#dc3545' }}>{error}</div>;
    }

    if (!dashboard || dashboard.members.length === 0) {
        return (
            <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', marginTop: '20px' }}>
                <h3 style={{ margin: '0 0 10px' }}>📊 Squad Dashboard</h3>
                <p style={{ color: '#666' }}>No members have linked their {getGameName()} accounts yet.</p>
            </div>
        );
    }

    const { members, insights } = dashboard;

    const renderInsights = () => {
        if (!insights || insights.length === 0) {
            return (
                <div style={{ padding: '15px', background: '#fff', borderRadius: '8px', marginBottom: '20px', color: '#666', textAlign: 'center' }}>
                    No insights available yet. Stats will appear after members play ranked games.
                </div>
            );
        }

        return (
            <div style={{ marginBottom: '20px' }}>
                <h4 style={{ margin: '0 0 15px', color: '#333' }}>🏅 Squad Insights</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                    {insights.map((insight, idx) => (
                        <div
                            key={idx}
                            style={{
                                background: '#fff',
                                padding: '15px',
                                borderRadius: '8px',
                                border: '1px solid #dee2e6',
                                position: 'relative'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <span style={{ fontSize: '24px' }}>{insight.icon}</span>
                                <span style={{ fontWeight: 'bold', color: '#333' }}>{insight.title}</span>
                            </div>
                            {insight.username && (
                                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0070f3', marginBottom: '4px' }}>
                                    @{insight.username}
                                </div>
                            )}
                            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#28a745', marginBottom: '8px' }}>
                                {insight.value}
                            </div>
                            <div style={{ fontSize: '12px', color: '#666', lineHeight: '1.4' }}>
                                {insight.explanation}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    const renderLoLTable = () => (
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
                <tr style={{ background: '#e9ecef' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Player</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Riot ID</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Rank</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>W/L</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Win Rate</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Level</th>
                </tr>
            </thead>
            <tbody>
                {members.map((member, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #dee2e6' }}>
                        <td style={{ padding: '12px' }}><strong>@{member.username}</strong></td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>{member.gamePlayerName}</td>
                        {member.statsHidden ? (
                            <td colSpan="4" style={{ padding: '12px', textAlign: 'center', color: '#999', fontStyle: 'italic' }}>Stats hidden</td>
                        ) : (
                            <>
                                <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#ffc107' }}>{member.stats.rank}</td>
                                <td style={{ padding: '12px', textAlign: 'center' }}>{member.stats.wins}/{member.stats.losses}</td>
                                <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#0070f3' }}>{member.stats.winRate}%</td>
                                <td style={{ padding: '12px', textAlign: 'center' }}>{member.stats.level}</td>
                            </>
                        )}
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const renderTFTTable = () => (
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
                <tr style={{ background: '#e9ecef' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Player</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Riot ID</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Rank</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Wins</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Games</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Win Rate</th>
                </tr>
            </thead>
            <tbody>
                {members.map((member, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #dee2e6' }}>
                        <td style={{ padding: '12px' }}><strong>@{member.username}</strong></td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>{member.gamePlayerName}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#ffc107' }}>{member.stats.rank}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#28a745' }}>{member.stats.wins}</td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>{member.stats.gamesPlayed}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#0070f3' }}>{member.stats.winRate}%</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const renderPubgTable = () => (
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px', overflow: 'hidden' }}>
            <thead>
                <tr style={{ background: '#e9ecef' }}>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Player</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>PUBG Name</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Wins</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Kills</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>K/D</th>
                    <th style={{ padding: '12px', textAlign: 'center', borderBottom: '1px solid #dee2e6' }}>Rounds</th>
                </tr>
            </thead>
            <tbody>
                {members.map((member, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #dee2e6' }}>
                        <td style={{ padding: '12px' }}><strong>@{member.username}</strong></td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>{member.gamePlayerName}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#28a745' }}>{member.stats.wins}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#dc3545' }}>{member.stats.kills}</td>
                        <td style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#0070f3' }}>{member.stats.kd}</td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>{member.stats.roundsPlayed}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const getLastUpdateText = () => {
        if (!members || members.length === 0) return '';
        const latest = members.reduce((max, m) => {
            if (!m.lastStatsUpdate) return max;
            return new Date(m.lastStatsUpdate) > new Date(max) ? m.lastStatsUpdate : max;
        }, members[0]?.lastStatsUpdate);

        if (!latest) return 'Never updated';

        const mins = Math.floor((Date.now() - new Date(latest).getTime()) / 60000);
        if (mins < 1) return 'Updated just now';
        if (mins < 60) return `Updated ${mins}m ago`;
        return `Updated ${Math.floor(mins / 60)}h ago`;
    };

    return (
        <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '8px', marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0 }}>📊 {getGameName()} Squad Dashboard</h3>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#666' }}>{getLastUpdateText()}</span>
                    <span style={{ fontSize: '14px', color: '#666' }}>{members.length} linked</span>
                    <button
                        onClick={handleRefresh}
                        disabled={refreshing || cooldown > 0}
                        style={{
                            padding: '6px 12px',
                            background: cooldown > 0 ? '#6c757d' : '#0070f3',
                            color: 'white',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: cooldown > 0 ? 'not-allowed' : 'pointer',
                            fontSize: '12px'
                        }}
                    >
                        {refreshing ? 'Refreshing...' : cooldown > 0 ? `Wait ${Math.ceil(cooldown / 60)}m` : 'Refresh Stats'}
                    </button>
                </div>
            </div>

            {refreshError && (
                <div style={{ padding: '10px', background: '#fff3cd', borderRadius: '5px', marginBottom: '15px', color: '#856404', fontSize: '13px' }}>
                    ⚠️ {refreshError}
                </div>
            )}

            {renderInsights()}

            <h4 style={{ margin: '0 0 10px' }}>Member Stats</h4>
            <div style={{ overflowX: 'auto' }}>
                {normalizedGameId === 'lol' && renderLoLTable()}
                {normalizedGameId === 'tft' && renderTFTTable()}
                {normalizedGameId === 'pubg' && renderPubgTable()}
            </div>
        </div>
    );
}
