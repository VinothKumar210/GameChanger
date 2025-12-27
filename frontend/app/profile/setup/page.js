'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp } from '../../../lib/motion';
import { useMotionSafe } from '../../../lib/motion/hooks';
import { PageWrapper, MotionButton, LoadingPulse } from '../../../lib/motion/components';

export default function ProfileSetupPage() {
    const { user, refreshProfile, loading: authLoading } = useAuth();
    const [username, setUsername] = useState('');
    const [nickname, setNickname] = useState('');
    const [error, setError] = useState('');
    const [checking, setChecking] = useState(false);
    const [available, setAvailable] = useState(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { isReduced } = useMotionSafe();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!username || username.length < 3) {
            setAvailable(null);
            return;
        }

        const timer = setTimeout(async () => {
            setChecking(true);
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/check-username/${username}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                setAvailable(data.available);
            } catch (err) {
                setAvailable(null);
            } finally {
                setChecking(false);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [username, user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (username.length < 3) {
            setError('Username must be at least 3 characters.');
            return;
        }

        if (!available) {
            setError('This username is already taken. Try another one.');
            return;
        }

        setLoading(true);

        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/profile`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, nickname })
            });

            const data = await res.json();

            if (res.ok) {
                await refreshProfile();
                router.push('/');
            } else {
                setError(data.error || 'Failed to save profile. Please try again.');
            }
        } catch (err) {
            setError('Network error. Check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return (
            <main style={{ maxWidth: '500px', margin: '0 auto', padding: 'var(--space-8)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <LoadingPulse isLoading={true}>
                    <p style={{ color: 'var(--text-secondary)' }}>Loading...</p>
                </LoadingPulse>
            </main>
        );
    }

    return (
        <PageWrapper>
            <main style={{ maxWidth: '500px', margin: '0 auto', padding: 'var(--space-8)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <motion.div
                    variants={fadeUp}
                    initial={isReduced ? false : 'hidden'}
                    animate="visible"
                >
                    <h1 style={{ marginBottom: 'var(--space-2)' }}>Set up your profile</h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>
                        Choose a unique username. This is how other players will find you.
                    </p>

                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                style={{
                                    padding: 'var(--space-4)',
                                    background: 'rgba(239, 68, 68, 0.1)',
                                    border: '1px solid var(--accent-danger)',
                                    borderRadius: 'var(--radius-md)',
                                    marginBottom: 'var(--space-4)',
                                    color: 'var(--accent-danger)',
                                    fontSize: 'var(--text-sm)'
                                }}
                            >
                                {error}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: 'var(--space-5)' }}>
                            <label htmlFor="username" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Username <span style={{ color: 'var(--accent-danger)' }}>*</span>
                            </label>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                                required
                                minLength={3}
                                maxLength={20}
                                placeholder="e.g., progamer123"
                                style={{ width: '100%' }}
                            />
                            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-2)' }}>
                                3-20 characters. Letters, numbers, and underscores only.
                            </p>
                            <AnimatePresence mode="wait">
                                {checking && (
                                    <motion.p
                                        key="checking"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginTop: 'var(--space-2)' }}
                                    >
                                        Checking availability...
                                    </motion.p>
                                )}
                                {!checking && available === true && (
                                    <motion.p
                                        key="available"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        style={{ fontSize: 'var(--text-sm)', color: 'var(--accent-success)', marginTop: 'var(--space-2)' }}
                                    >
                                        ✓ Username is available
                                    </motion.p>
                                )}
                                {!checking && available === false && (
                                    <motion.p
                                        key="taken"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        style={{ fontSize: 'var(--text-sm)', color: 'var(--accent-danger)', marginTop: 'var(--space-2)' }}
                                    >
                                        ✗ Username is already taken
                                    </motion.p>
                                )}
                            </AnimatePresence>
                        </div>

                        <div style={{ marginBottom: 'var(--space-6)' }}>
                            <label htmlFor="nickname" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Display Name <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
                            </label>
                            <input
                                id="nickname"
                                type="text"
                                value={nickname}
                                onChange={(e) => setNickname(e.target.value)}
                                maxLength={50}
                                placeholder="How you want to be called"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <MotionButton
                            type="submit"
                            disabled={loading || !available}
                            className={available ? 'btn btn-primary' : 'btn btn-secondary'}
                            style={{ width: '100%' }}
                        >
                            {loading ? 'Saving...' : 'Continue'}
                        </MotionButton>
                    </form>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
