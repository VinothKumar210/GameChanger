'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { staggerContainer, staggerItem, fadeUp } from '../../lib/motion';
import { useMotionSafe, usePageTransition } from '../../lib/motion/hooks';
import { PageWrapper, MotionButton, LoadingPulse } from '../../lib/motion/components';

export default function CommunitiesPage() {
    const { user, profile, loading: authLoading } = useAuth();
    const [communities, setCommunities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const router = useRouter();
    const { isReduced } = useMotionSafe();
    const transitionProps = usePageTransition();

    const roleLabels = {
        leader: '👑 Leader',
        captain: '⚔️ Captain',
        player: '🎮 Player'
    };

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        if (profile && !profile.username) {
            router.push('/profile/setup');
            return;
        }

        const fetchCommunities = async () => {
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) {
                    setCommunities(data.communities || []);
                } else {
                    setError(data.error);
                }
            } catch (err) {
                setError('Failed to load squads');
            } finally {
                setLoading(false);
            }
        };

        fetchCommunities();
    }, [user, profile, authLoading, router]);

    if (authLoading || loading) {
        return (
            <main style={{ maxWidth: '900px', margin: '0 auto', padding: 'var(--space-8)' }}>
                <LoadingPulse isLoading={true}>
                    <p style={{ color: 'var(--text-secondary)' }}>Loading squads...</p>
                </LoadingPulse>
            </main>
        );
    }

    return (
        <PageWrapper>
            <main style={{ maxWidth: '900px', margin: '0 auto', padding: 'var(--space-8)' }}>
                <motion.div
                    variants={fadeUp}
                    initial={isReduced ? false : 'hidden'}
                    animate="visible"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-8)' }}
                >
                    <h1 style={{ margin: 0 }}>My Squads</h1>
                    <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                        <MotionButton
                            onClick={() => router.push('/communities/create')}
                            className="btn btn-primary"
                        >
                            Create Squad
                        </MotionButton>
                        <MotionButton
                            onClick={() => router.push('/communities/join')}
                            className="btn btn-success"
                        >
                            Join Squad
                        </MotionButton>
                    </div>
                </motion.div>

                {error && <p style={{ color: 'var(--accent-danger)' }}>{error}</p>}

                {communities.length === 0 ? (
                    <motion.p
                        initial={isReduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        You haven't joined any squads yet. Create one or join using an invite code!
                    </motion.p>
                ) : (
                    <motion.ul
                        variants={staggerContainer}
                        {...transitionProps}
                        style={{ listStyle: 'none', padding: 0, margin: 0 }}
                    >
                        {communities.map((community, index) => (
                            <motion.li
                                key={community._id}
                                variants={staggerItem}
                                whileHover={isReduced ? {} : { scale: 1.01, x: 4 }}
                                className="card card-interactive"
                                style={{
                                    marginBottom: 'var(--space-3)',
                                    cursor: 'pointer'
                                }}
                                onClick={() => router.push(`/communities/${community._id}`)}
                            >
                                <h3 style={{ margin: '0 0 var(--space-2) 0' }}>{community.name}</h3>
                                <p style={{ margin: 0, color: 'var(--text-tertiary)', fontSize: 'var(--text-sm)' }}>
                                    {community.type === 'game' ? `🎮 ${community.gameId?.toUpperCase()}` : '👥 General'} · {roleLabels[community.role] || community.role}
                                </p>
                            </motion.li>
                        ))}
                    </motion.ul>
                )}

                <motion.div
                    initial={isReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    style={{ marginTop: 'var(--space-8)' }}
                >
                    <a href="/" style={{ color: 'var(--text-secondary)' }}>← Back to Home</a>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
