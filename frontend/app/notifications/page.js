'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { staggerContainer, staggerItem, fadeUp } from '../../lib/motion';
import { useMotionSafe, usePageTransition } from '../../lib/motion/hooks';
import { PageWrapper, MotionButton, LoadingPulse } from '../../lib/motion/components';

export default function NotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const { isReduced } = useMotionSafe();
    const transitionProps = usePageTransition();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }

        const fetchNotifications = async () => {
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) {
                    setNotifications(data.notifications || []);
                }
            } catch (err) {
                console.error('Failed to load notifications');
            } finally {
                setLoading(false);
            }
        };

        fetchNotifications();
    }, [user, authLoading, router]);

    const handleMarkAllRead = async () => {
        try {
            const token = await user.getIdToken();
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/read-all`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setNotifications(notifications.map(n => ({ ...n, read: true })));
        } catch (err) {
            console.error('Failed to mark all as read');
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'invite_received': return '📩';
            case 'invite_accepted': return '✅';
            case 'invite_declined': return '❌';
            case 'new_top_performer': return '🏆';
            case 'rank_change': return '📈';
            case 'member_joined': return '🎮';
            case 'leader_change': return '👑';
            default: return '🔔';
        }
    };

    const formatTime = (date) => {
        const d = new Date(date);
        const now = new Date();
        const diff = now - d;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours < 1) return 'Just now';
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    };

    if (authLoading || loading) {
        return (
            <main style={{ maxWidth: '800px', margin: '50px auto', padding: '20px' }}>
                <LoadingPulse isLoading={true}>
                    <p>Loading notifications...</p>
                </LoadingPulse>
            </main>
        );
    }

    const hasUnread = notifications.some(n => !n.read);

    return (
        <PageWrapper>
            <main style={{ maxWidth: '800px', margin: '50px auto', padding: '20px' }}>
                <motion.div
                    variants={fadeUp}
                    initial={isReduced ? false : 'hidden'}
                    animate="visible"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}
                >
                    <h1 style={{ margin: 0 }}>🔔 Notifications</h1>
                    <AnimatePresence>
                        {hasUnread && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                            >
                                <MotionButton
                                    onClick={handleMarkAllRead}
                                    style={{ padding: '8px 16px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                                >
                                    Mark all as read
                                </MotionButton>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                {notifications.length === 0 ? (
                    <motion.p
                        initial={isReduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ color: '#888' }}
                    >
                        No notifications yet
                    </motion.p>
                ) : (
                    <motion.ul
                        variants={staggerContainer}
                        {...transitionProps}
                        style={{ listStyle: 'none', padding: 0, margin: 0 }}
                    >
                        <AnimatePresence>
                            {notifications.map((notification, index) => (
                                <motion.li
                                    key={notification._id}
                                    variants={staggerItem}
                                    layout={!isReduced}
                                    style={{
                                        padding: '16px',
                                        border: '1px solid #eee',
                                        marginBottom: '10px',
                                        borderRadius: '10px',
                                        background: notification.read ? '#fff' : '#f0f9ff',
                                        borderLeft: notification.read ? '1px solid #eee' : '4px solid #0070f3'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                        <motion.span
                                            initial={isReduced ? false : { scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: index * 0.05, type: 'spring' }}
                                            style={{ fontSize: '24px' }}
                                        >
                                            {getIcon(notification.type)}
                                        </motion.span>
                                        <div style={{ flex: 1 }}>
                                            <p style={{ margin: 0 }}>{notification.message}</p>
                                            {notification.reason && (
                                                <p style={{ margin: '4px 0 0', color: '#888', fontSize: '12px', fontStyle: 'italic' }}>
                                                    {notification.reason}
                                                </p>
                                            )}
                                            <p style={{ margin: '6px 0 0', color: '#888', fontSize: '12px' }}>
                                                {formatTime(notification.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                </motion.li>
                            ))}
                        </AnimatePresence>
                    </motion.ul>
                )}

                <motion.div
                    initial={isReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    style={{ marginTop: '30px' }}
                >
                    <a href="/">← Back to Home</a>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
