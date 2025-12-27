'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp, staggerItem, buttonTap } from '../lib/motion';
import { useMotionSafe } from '../lib/motion/hooks';
import { LoadingPulse, StateTransition } from '../lib/motion/components';

export default function SquadPreferences({ communityId, user }) {
    const [preferences, setPreferences] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const { isReduced } = useMotionSafe();

    useEffect(() => {
        fetchPreferences();
    }, [communityId, user]);

    const fetchPreferences = async () => {
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${communityId}/preferences`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setPreferences(data.preferences);
            }
        } catch (err) {
            console.error('Failed to load preferences');
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = async (key, value) => {
        setSaving(true);
        setMessage('');

        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${communityId}/preferences`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ [key]: value })
            });

            const data = await res.json();
            if (res.ok) {
                setPreferences(data.preferences);
                setMessage('Saved');
                setTimeout(() => setMessage(''), 2000);
            }
        } catch (err) {
            setMessage('Failed to save');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <LoadingPulse isLoading={true}>
                <div style={{ padding: '15px', background: '#f8f9fa', borderRadius: '10px', marginTop: '20px' }}>
                    <p style={{ color: '#666', margin: 0 }}>Loading preferences...</p>
                </div>
            </LoadingPulse>
        );
    }

    if (!preferences) {
        return null;
    }

    const preferenceItems = [
        {
            key: 'showStatsToSquad',
            title: 'Show my stats to squad',
            description: 'Other members can see your game stats and rank'
        },
        {
            key: 'notifyStatChanges',
            title: 'Stat change notifications',
            description: 'Get notified when members rank up or down'
        },
        {
            key: 'notifySquadActivity',
            title: 'Squad activity notifications',
            description: 'Get notified when members join or leadership changes'
        }
    ];

    return (
        <motion.div
            variants={fadeUp}
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            style={{ padding: '20px', background: '#f8f9fa', borderRadius: '10px', marginTop: '20px' }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h4 style={{ margin: 0 }}>⚙️ My Preferences</h4>
                <AnimatePresence mode="wait">
                    {message && (
                        <motion.span
                            key={message}
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            style={{ fontSize: '12px', color: message === 'Saved' ? '#22c55e' : '#dc3545' }}
                        >
                            {message}
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {preferenceItems.map((item, index) => {
                    const enabled = preferences[item.key] !== false;

                    return (
                        <motion.div
                            key={item.key}
                            initial={isReduced ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: isReduced ? 0 : index * 0.05 }}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '14px',
                                background: '#fff',
                                borderRadius: '8px'
                            }}
                        >
                            <div>
                                <div style={{ fontWeight: 500, marginBottom: '4px' }}>{item.title}</div>
                                <div style={{ fontSize: '12px', color: '#888' }}>{item.description}</div>
                            </div>
                            <motion.button
                                whileTap={isReduced ? {} : { scale: 0.95 }}
                                onClick={() => !saving && handleToggle(item.key, !enabled)}
                                disabled={saving}
                                style={{
                                    width: '52px',
                                    height: '28px',
                                    background: enabled ? '#22c55e' : '#d1d5db',
                                    borderRadius: '14px',
                                    position: 'relative',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    border: 'none',
                                    padding: 0
                                }}
                            >
                                <motion.div
                                    animate={{ x: enabled ? 24 : 2 }}
                                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                                    style={{
                                        width: '24px',
                                        height: '24px',
                                        background: '#fff',
                                        borderRadius: '50%',
                                        position: 'absolute',
                                        top: '2px',
                                        left: 0,
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.15)'
                                    }}
                                />
                            </motion.button>
                        </motion.div>
                    );
                })}
            </div>
        </motion.div>
    );
}
