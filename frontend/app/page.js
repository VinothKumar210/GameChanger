'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { fadeUp } from '../lib/motion';
import { useMotionSafe } from '../lib/motion/hooks';
import { PageWrapper, MotionButton, LoadingPulse } from '../lib/motion/components';

export default function Home() {
    const { user, profile, loading, logout } = useAuth();
    const router = useRouter();
    const [unreadCount, setUnreadCount] = useState(0);
    const [inviteCount, setInviteCount] = useState(0);
    const { isReduced } = useMotionSafe();

    useEffect(() => {
        if (!loading && user && profile && !profile.username) {
            router.push('/profile/setup');
        }
    }, [loading, user, profile, router]);

    useEffect(() => {
        if (!user) return;

        const fetchCounts = async () => {
            try {
                const token = await user.getIdToken();

                const notifRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifications/unread-count`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (notifRes.ok) {
                    const data = await notifRes.json();
                    setUnreadCount(data.count || 0);
                }

                const inviteRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/invites`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (inviteRes.ok) {
                    const data = await inviteRes.json();
                    setInviteCount(data.invites?.length || 0);
                }
            } catch (err) {
                // Silent fail - counts aren't critical
            }
        };

        fetchCounts();
    }, [user]);

    if (loading) {
        return (
            <main style={{ maxWidth: '600px', margin: '0 auto', padding: 'var(--space-12)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LoadingPulse isLoading={true}>
                    <p style={{ color: 'var(--text-secondary)' }}>Loading...</p>
                </LoadingPulse>
            </main>
        );
    }

    if (!user) {
        return (
            <PageWrapper>
                <main style={{ maxWidth: '500px', margin: '0 auto', padding: 'var(--space-12)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <motion.div
                        variants={fadeUp}
                        initial={isReduced ? false : 'hidden'}
                        animate="visible"
                        style={{ textAlign: 'center' }}
                    >
                        <h1 style={{ fontSize: 'var(--text-3xl)', marginBottom: 'var(--space-4)' }}>
                            🎮 GameChanger
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-lg)', marginBottom: 'var(--space-8)' }}>
                            Build squads. Track stats. Dominate together.
                        </p>
                        <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center' }}>
                            <MotionButton
                                onClick={() => router.push('/login')}
                                className="btn btn-primary"
                                style={{ padding: 'var(--space-4) var(--space-8)', fontSize: 'var(--text-base)' }}
                            >
                                Login
                            </MotionButton>
                            <MotionButton
                                onClick={() => router.push('/signup')}
                                className="btn btn-success"
                                style={{ padding: 'var(--space-4) var(--space-8)', fontSize: 'var(--text-base)' }}
                            >
                                Sign Up
                            </MotionButton>
                        </div>
                    </motion.div>
                </main>
            </PageWrapper>
        );
    }

    const handleLogout = async () => {
        if (!confirm('Are you sure you want to log out?')) return;
        await logout();
        router.push('/login');
    };

    return (
        <PageWrapper>
            <main style={{ maxWidth: '600px', margin: '0 auto', padding: 'var(--space-8)' }}>
                <motion.div
                    variants={fadeUp}
                    initial={isReduced ? false : 'hidden'}
                    animate="visible"
                >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)' }}>
                        <h1 style={{ margin: 0 }}>🎮 GameChanger</h1>
                        <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                            <a href="/invites" style={{ position: 'relative', fontSize: '24px', textDecoration: 'none' }}>
                                📩
                                {inviteCount > 0 && (
                                    <span style={{ position: 'absolute', top: '-5px', right: '-8px', background: 'var(--accent-danger)', color: 'white', borderRadius: 'var(--radius-full)', padding: '2px 6px', fontSize: 'var(--text-xs)', fontWeight: 'bold' }}>
                                        {inviteCount}
                                    </span>
                                )}
                            </a>
                            <a href="/notifications" style={{ position: 'relative', fontSize: '24px', textDecoration: 'none' }}>
                                🔔
                                {unreadCount > 0 && (
                                    <span style={{ position: 'absolute', top: '-5px', right: '-8px', background: 'var(--accent-danger)', color: 'white', borderRadius: 'var(--radius-full)', padding: '2px 6px', fontSize: 'var(--text-xs)', fontWeight: 'bold' }}>
                                        {unreadCount}
                                    </span>
                                )}
                            </a>
                        </div>
                    </div>

                    <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                        {profile?.username ? (
                            <p style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
                                Welcome back, <strong style={{ color: 'var(--accent-primary)' }}>@{profile.username}</strong>!
                            </p>
                        ) : (
                            <p style={{ margin: 0 }}>Welcome, {user.email}</p>
                        )}
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                        <MotionButton
                            onClick={() => router.push('/communities')}
                            className="btn btn-primary"
                        >
                            My Squads
                        </MotionButton>
                        <MotionButton
                            onClick={() => router.push('/invites')}
                            className="btn btn-success"
                        >
                            Invites {inviteCount > 0 && `(${inviteCount})`}
                        </MotionButton>
                        <MotionButton
                            onClick={() => router.push('/profile/setup')}
                            className="btn btn-secondary"
                        >
                            Edit Profile
                        </MotionButton>
                        <MotionButton
                            onClick={handleLogout}
                            className="btn btn-danger"
                        >
                            Logout
                        </MotionButton>
                    </div>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
