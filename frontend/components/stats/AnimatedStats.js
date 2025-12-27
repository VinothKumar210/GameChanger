'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import { duration, easing } from '../../lib/motion/tokens';
import { useMotionSafe } from '../../lib/motion/hooks';

export function AnimatedNumber({ value, decimals = 0, prefix = '', suffix = '' }) {
    const { isReduced } = useMotionSafe();
    const prevValue = useRef(value);
    const [displayValue, setDisplayValue] = useState(value);

    const spring = useSpring(prevValue.current, {
        stiffness: 100,
        damping: 30,
        duration: isReduced ? 0 : duration.slow * 1000
    });

    useEffect(() => {
        spring.set(value);
        prevValue.current = value;
    }, [value, spring]);

    useEffect(() => {
        return spring.on('change', (latest) => {
            setDisplayValue(latest);
        });
    }, [spring]);

    const formattedValue = typeof displayValue === 'number'
        ? displayValue.toFixed(decimals)
        : displayValue;

    return (
        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            {prefix}{formattedValue}{suffix}
        </span>
    );
}

export function AnimatedRank({ tier, division, lp, previousLp }) {
    const { isReduced } = useMotionSafe();
    const lpChange = previousLp !== undefined ? lp - previousLp : 0;
    const isPositive = lpChange > 0;
    const showChange = lpChange !== 0;

    const tierColors = {
        IRON: '#5c5c5c',
        BRONZE: '#8b4513',
        SILVER: '#a8a8a8',
        GOLD: '#ffd700',
        PLATINUM: '#00cec9',
        EMERALD: '#00b894',
        DIAMOND: '#74b9ff',
        MASTER: '#a855f7',
        GRANDMASTER: '#dc2626',
        CHALLENGER: '#f0c14b'
    };

    return (
        <motion.div
            initial={isReduced ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
            <span style={{
                fontWeight: 600,
                color: tierColors[tier] || '#333'
            }}>
                {tier} {division}
            </span>

            <motion.span
                key={lp}
                initial={isReduced ? false : { opacity: 0, y: isPositive ? 10 : -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: duration.normal }}
                style={{ fontSize: '14px', color: '#666' }}
            >
                <AnimatedNumber value={lp} suffix=" LP" />
            </motion.span>

            <AnimatePresence>
                {showChange && (
                    <motion.span
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        style={{
                            fontSize: '12px',
                            color: isPositive ? '#22c55e' : '#ef4444',
                            fontWeight: 500
                        }}
                    >
                        {isPositive ? '+' : ''}{lpChange}
                    </motion.span>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export function AnimatedStatCard({ label, value, previousValue, icon, unit = '' }) {
    const { isReduced } = useMotionSafe();
    const change = previousValue !== undefined ? value - previousValue : 0;
    const isPositive = change > 0;
    const showChange = change !== 0 && previousValue !== undefined;

    return (
        <motion.div
            initial={isReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={isReduced ? {} : { scale: 1.02 }}
            transition={{ duration: duration.normal }}
            style={{
                padding: '16px',
                background: '#f8f9fa',
                borderRadius: '10px',
                minWidth: '120px'
            }}
        >
            <div style={{
                fontSize: '12px',
                color: '#888',
                marginBottom: '4px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
            }}>
                {icon && <span>{icon}</span>}
                {label}
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <motion.span
                    key={value}
                    initial={isReduced ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                        fontSize: '24px',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums'
                    }}
                >
                    <AnimatedNumber
                        value={value}
                        decimals={typeof value === 'number' && value % 1 !== 0 ? 2 : 0}
                    />
                    {unit && <span style={{ fontSize: '14px', color: '#666' }}>{unit}</span>}
                </motion.span>

                <AnimatePresence>
                    {showChange && (
                        <motion.span
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                fontSize: '12px',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                background: isPositive ? '#dcfce7' : '#fee2e2',
                                color: isPositive ? '#22c55e' : '#ef4444'
                            }}
                        >
                            {isPositive ? '↑' : '↓'} {Math.abs(change).toFixed(change % 1 !== 0 ? 2 : 0)}
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
}

export function RankingList({ items, keyField = 'userId', renderItem }) {
    const { isReduced } = useMotionSafe();

    return (
        <motion.div
            initial={isReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
        >
            <AnimatePresence mode="popLayout">
                {items.map((item, index) => (
                    <motion.div
                        key={item[keyField]}
                        layout={!isReduced}
                        initial={isReduced ? false : { opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{
                            duration: duration.normal,
                            delay: isReduced ? 0 : index * 0.05
                        }}
                    >
                        {renderItem(item, index)}
                    </motion.div>
                ))}
            </AnimatePresence>
        </motion.div>
    );
}

export function RankingItem({ rank, username, value, unit = '', isHighlighted = false, previousRank }) {
    const { isReduced } = useMotionSafe();
    const rankChange = previousRank !== undefined ? previousRank - rank : 0;
    const rankUp = rankChange > 0;
    const rankDown = rankChange < 0;

    const getMedal = (r) => {
        if (r === 1) return '🥇';
        if (r === 2) return '🥈';
        if (r === 3) return '🥉';
        return `#${r}`;
    };

    return (
        <motion.div
            animate={isHighlighted && !isReduced ? {
                boxShadow: ['0 0 0 0 rgba(0,112,243,0)', '0 0 0 4px rgba(0,112,243,0.2)', '0 0 0 0 rgba(0,112,243,0)']
            } : {}}
            transition={{ duration: 1.5, repeat: isHighlighted ? 2 : 0 }}
            style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px 16px',
                background: isHighlighted ? '#e3f2fd' : '#f8f9fa',
                borderRadius: '8px',
                gap: '12px'
            }}
        >
            <div style={{
                minWidth: '36px',
                textAlign: 'center',
                fontSize: rank <= 3 ? '20px' : '14px',
                fontWeight: rank <= 3 ? 400 : 600,
                color: rank > 3 ? '#666' : undefined
            }}>
                {getMedal(rank)}
            </div>

            <AnimatePresence>
                {rankChange !== 0 && (
                    <motion.span
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            fontSize: '10px',
                            color: rankUp ? '#22c55e' : '#ef4444'
                        }}
                    >
                        {rankUp ? '▲' : '▼'}{Math.abs(rankChange)}
                    </motion.span>
                )}
            </AnimatePresence>

            <div style={{ flex: 1, fontWeight: 500 }}>
                @{username}
            </div>

            <motion.div
                key={value}
                initial={isReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                    fontWeight: 600,
                    color: '#333',
                    fontVariantNumeric: 'tabular-nums'
                }}
            >
                <AnimatedNumber value={value} decimals={typeof value === 'number' && value % 1 !== 0 ? 2 : 0} />
                {unit && <span style={{ fontWeight: 400, color: '#888', marginLeft: '4px' }}>{unit}</span>}
            </motion.div>
        </motion.div>
    );
}
