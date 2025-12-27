'use client';

import { motion } from 'framer-motion';
import { staggerContainer, staggerItem, buttonTap } from '../../lib/motion';
import { useMotionSafe, usePageTransition } from '../../lib/motion/hooks';

export function MemberList({ members, currentUserId, role, onRoleChange, onKick }) {
    const transitionProps = usePageTransition();
    const { isReduced } = useMotionSafe();

    const roleLabels = {
        leader: '👑 Leader',
        captain: '⚔️ Captain',
        player: '🎮 Player'
    };

    const canManageRole = (member) => {
        if (member.userId === currentUserId) return false;
        if (role === 'leader') return member.role !== 'leader';
        if (role === 'captain') return member.role === 'player';
        return false;
    };

    const canKick = (member) => {
        if (member.userId === currentUserId) return false;
        if (role === 'leader') return member.role !== 'leader';
        if (role === 'captain') return member.role === 'player';
        return false;
    };

    return (
        <div style={{ marginBottom: 'var(--space-6)' }}>
            <h2 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-xl)' }}>
                Squad ({members.length})
            </h2>

            <motion.ul
                variants={staggerContainer}
                {...transitionProps}
                style={{ listStyle: 'none', padding: 0, margin: 0 }}
            >
                {members.map((member, index) => (
                    <motion.li
                        key={member.userId}
                        variants={staggerItem}
                        custom={index}
                        className="card card-interactive"
                        style={{
                            marginBottom: 'var(--space-3)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: member.userId === currentUserId
                                ? 'var(--bg-elevated)'
                                : 'var(--bg-surface)'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                            <div>
                                <strong style={{ color: 'var(--text-primary)' }}>
                                    @{member.username || 'unknown'}
                                </strong>
                                {member.nickname && (
                                    <span style={{ color: 'var(--text-tertiary)', marginLeft: 'var(--space-2)' }}>
                                        {member.nickname}
                                    </span>
                                )}
                                {member.userId === currentUserId && (
                                    <span style={{
                                        marginLeft: 'var(--space-2)',
                                        fontSize: 'var(--text-xs)',
                                        color: 'var(--text-muted)'
                                    }}>
                                        (you)
                                    </span>
                                )}
                            </div>
                            <span className={
                                member.role === 'leader' ? 'badge-warning' :
                                    member.role === 'captain' ? 'badge-accent' : 'badge'
                            }>
                                {roleLabels[member.role]}
                            </span>
                        </div>

                        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                            {canManageRole(member) && (
                                <select
                                    value={member.role}
                                    onChange={(e) => onRoleChange(member.userId, e.target.value)}
                                    style={{
                                        padding: 'var(--space-2) var(--space-3)',
                                        fontSize: 'var(--text-sm)'
                                    }}
                                >
                                    <option value="player">🎮 Player</option>
                                    <option value="captain">⚔️ Captain</option>
                                </select>
                            )}

                            {canKick(member) && (
                                <motion.button
                                    whileTap={isReduced ? {} : buttonTap}
                                    onClick={() => onKick(member.userId)}
                                    className="btn btn-danger"
                                    style={{ fontSize: 'var(--text-xs)', padding: 'var(--space-2) var(--space-3)' }}
                                >
                                    Remove
                                </motion.button>
                            )}
                        </div>
                    </motion.li>
                ))}
            </motion.ul>
        </div>
    );
}
