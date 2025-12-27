'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { staggerContainer, staggerItem, fadeUp, buttonTap } from '../../lib/motion';
import { useMotionSafe, usePageTransition } from '../../lib/motion/hooks';
import { StateTransition, LoadingPulse } from '../../lib/motion/components';
import { AnimatedNumber, AnimatedRank, AnimatedStatCard, RankingList, RankingItem } from '../stats';

export function InsightsPanel({ communityId, user, gameId, squadType }) {
    const [dashboard, setDashboard] = useState(null);
    const [prevDashboard, setPrevDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const transitionProps = usePageTransition();
    const { isReduced } = useMotionSafe();

    const fetchDashboard = async () => {
        if (!user || squadType !== 'game') return;

        try {
            const token = await user.getIdToken();
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/dashboard`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );

            if (res.ok) {
                const data = await res.json();
                setPrevDashboard(dashboard);
                setDashboard(data);
            }
        } catch (err) {
            setError('Failed to load dashboard');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, [communityId, user, squadType]);

    const handleRefresh = async () => {
        if (refreshing) return;
        setRefreshing(true);
        setError('');

        try {
            const token = await user.getIdToken();
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/refresh-stats`,
                { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } }
            );

            if (res.ok) {
                await fetchDashboard();
            } else {
                const data = await res.json();
                setError(data.error || 'Refresh failed');
            }
        } catch (err) {
            setError('Refresh failed');
        } finally {
            setRefreshing(false);
        }
    };

    if (squadType !== 'game') return null;

    if (loading) {
        return (
            <LoadingPulse isLoading={true}>
                <div style={{ padding: '24px', background: '#f8f9fa', borderRadius: '12px' }}>
                    <p style={{ color: '#666', margin: 0 }}>Loading stats...</p>
                </div>
            </LoadingPulse>
        );
    }

    const sortedMembers = dashboard?.members
        ?.filter(m => !m.statsHidden && m.stats)
        .sort((a, b) => (b.rankValue || 0) - (a.rankValue || 0)) || [];

    const getPreviousMember = (userId) => {
        return prevDashboard?.members?.find(m => m.userId === userId);
    };

    const getPreviousRank = (userId) => {
        if (!prevDashboard?.members) return undefined;
        const prevSorted = prevDashboard.members
            .filter(m => !m.statsHidden && m.stats)
            .sort((a, b) => (b.rankValue || 0) - (a.rankValue || 0));
        return prevSorted.findIndex(m => m.userId === userId) + 1 || undefined;
    };

    const getStatValue = (member) => {
        if (gameId === 'lol' && member.stats?.soloRank) {
            return member.stats.soloRank.lp;
        }
        if (gameId === 'tft' && member.stats?.ranked) {
            return member.stats.ranked.lp || 0;
        }
        if (gameId === 'pubg' && member.stats?.squad) {
            return member.stats.squad.kills || 0;
        }
        return 0;
    };

    const getStatUnit = () => {
        if (gameId === 'lol' || gameId === 'tft') return 'LP';
        if (gameId === 'pubg') return 'kills';
        return '';
    };

    return (
        <motion.div
            variants={fadeUp}
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            style={{ marginBottom: '24px' }}
        >
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px'
            }}>
                <h2 style={{ margin: 0 }}>📊 Squad Stats</h2>
                <motion.button
                    whileTap={isReduced ? {} : buttonTap}
                    onClick={handleRefresh}
                    disabled={refreshing}
                    style={{
                        padding: '10px 18px',
                        background: refreshing ? '#ddd' : '#0070f3',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: refreshing ? 'not-allowed' : 'pointer',
                        fontWeight: 500
                    }}
                >
                    <StateTransition state={refreshing ? 'refreshing' : 'idle'}>
                        {refreshing ? '↻ Refreshing...' : '↻ Refresh Stats'}
                    </StateTransition>
                </motion.button>
            </div>

            <AnimatePresence>
                {error && (
                    <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{ color: '#dc3545', marginBottom: '12px' }}
                    >
                        {error}
                    </motion.p>
                )}
            </AnimatePresence>

            {dashboard?.insights?.length > 0 && (
                <motion.div
                    variants={staggerContainer}
                    {...transitionProps}
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px',
                        marginBottom: '24px'
                    }}
                >
                    {dashboard.insights.map((insight, index) => (
                        <motion.div
                            key={insight.type || index}
                            variants={staggerItem}
                            style={{
                                padding: '14px 16px',
                                background: '#f0f9ff',
                                borderRadius: '10px',
                                borderLeft: '4px solid #0070f3'
                            }}
                        >
                            <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                                {insight.label}
                            </p>
                        </motion.div>
                    ))}
                </motion.div>
            )}

            {sortedMembers.length > 0 && (
                <div>
                    <h3 style={{ marginBottom: '12px', fontSize: '16px' }}>🏆 Squad Rankings</h3>
                    <RankingList
                        items={sortedMembers}
                        keyField="userId"
                        renderItem={(member, index) => {
                            const prevMember = getPreviousMember(member.userId);
                            const prevRank = getPreviousRank(member.userId);
                            const prevValue = prevMember ? getStatValue(prevMember) : undefined;

                            return (
                                <RankingItem
                                    rank={index + 1}
                                    previousRank={prevRank}
                                    username={member.username}
                                    value={getStatValue(member)}
                                    unit={getStatUnit()}
                                    isHighlighted={refreshing === false && prevRank !== undefined && prevRank !== index + 1}
                                />
                            );
                        }}
                    />
                </div>
            )}

            {dashboard?.members?.filter(m => m.statsHidden).length > 0 && (
                <motion.div
                    initial={isReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ marginTop: '16px', padding: '12px', background: '#f5f5f5', borderRadius: '8px' }}
                >
                    <p style={{ margin: 0, fontSize: '13px', color: '#888' }}>
                        🔒 {dashboard.members.filter(m => m.statsHidden).length} member(s) have hidden their stats
                    </p>
                </motion.div>
            )}

            {dashboard?.lastRefreshed && (
                <motion.p
                    key={dashboard.lastRefreshed}
                    initial={isReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ fontSize: '12px', color: '#999', marginTop: '16px' }}
                >
                    Updated: {new Date(dashboard.lastRefreshed).toLocaleString()}
                </motion.p>
            )}
        </motion.div>
    );
}
