'use client';

import { motion } from 'framer-motion';
import { fadeUp } from '../../lib/motion';
import { useMotionSafe } from '../../lib/motion/hooks';

export function SquadHeader({ community, role, memberCount }) {
    const { isReduced } = useMotionSafe();

    const roleLabels = {
        leader: '👑 Leader',
        captain: '⚔️ Captain',
        player: '🎮 Player'
    };

    const gameLabels = {
        lol: 'League of Legends',
        tft: 'Teamfight Tactics',
        pubg: 'PUBG'
    };

    const getGameBadgeClass = () => {
        const gameId = community.gameId?.toLowerCase();
        if (gameId === 'lol') return 'badge-lol';
        if (gameId === 'tft') return 'badge-tft';
        if (gameId === 'pubg') return 'badge-pubg';
        return 'badge';
    };

    return (
        <motion.div
            variants={fadeUp}
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            style={{
                padding: 'var(--space-6)',
                borderBottom: '1px solid var(--border-subtle)',
                marginBottom: 'var(--space-6)'
            }}
        >
            <h1 style={{ margin: 0, marginBottom: 'var(--space-2)' }}>
                {community.name}
            </h1>

            <div style={{
                display: 'flex',
                gap: 'var(--space-3)',
                alignItems: 'center',
                flexWrap: 'wrap',
                marginTop: 'var(--space-3)'
            }}>
                {community.type === 'game' && (
                    <span className={getGameBadgeClass()}>
                        🎮 {gameLabels[community.gameId] || community.gameId}
                    </span>
                )}

                <span className="badge">
                    👥 {memberCount} members
                </span>

                <span className={role === 'leader' ? 'badge-warning' : 'badge-success'}>
                    {roleLabels[role] || role}
                </span>
            </div>

            {community.description && (
                <p style={{
                    marginTop: 'var(--space-4)',
                    color: 'var(--text-secondary)',
                    margin: 'var(--space-4) 0 0 0'
                }}>
                    {community.description}
                </p>
            )}
        </motion.div>
    );
}
