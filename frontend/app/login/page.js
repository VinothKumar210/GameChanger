'use client';

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp } from '../../lib/motion';
import { useMotionSafe } from '../../lib/motion/hooks';
import { PageWrapper, MotionButton } from '../../lib/motion/components';

const friendlyErrors = {
    'auth/user-not-found': 'No account found with this email. Try signing up instead.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
    'auth/popup-closed-by-user': 'Sign-in was cancelled. Please try again.',
    'auth/invalid-credential': 'Invalid email or password. Please check and try again.'
};

const getFriendlyError = (error) => {
    const code = error?.code || '';
    return friendlyErrors[code] || error?.message || 'Something went wrong. Please try again.';
};

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login, loginWithGoogle } = useAuth();
    const router = useRouter();
    const { isReduced } = useMotionSafe();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(email, password);
            router.push('/');
        } catch (err) {
            setError(getFriendlyError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setError('');
        setLoading(true);

        try {
            await loginWithGoogle();
            router.push('/');
        } catch (err) {
            setError(getFriendlyError(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <PageWrapper>
            <main style={{ maxWidth: '420px', margin: '0 auto', padding: 'var(--space-8)', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <motion.div
                    variants={fadeUp}
                    initial={isReduced ? false : 'hidden'}
                    animate="visible"
                >
                    <h1 style={{ marginBottom: 'var(--space-2)' }}>Welcome back</h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>
                        Sign in to access your squads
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
                        <div style={{ marginBottom: 'var(--space-4)' }}>
                            <label htmlFor="email" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                placeholder="you@example.com"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <div style={{ marginBottom: 'var(--space-5)' }}>
                            <label htmlFor="password" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                placeholder="••••••••"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <MotionButton
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary"
                            style={{ width: '100%', marginBottom: 'var(--space-3)' }}
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                        </MotionButton>
                    </form>

                    <div style={{ position: 'relative', margin: 'var(--space-5) 0', textAlign: 'center' }}>
                        <span style={{ background: 'var(--bg-primary)', padding: '0 var(--space-3)', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                            or
                        </span>
                        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'var(--border-subtle)', zIndex: -1 }} />
                    </div>

                    <MotionButton
                        onClick={handleGoogleLogin}
                        disabled={loading}
                        className="btn btn-secondary"
                        style={{ width: '100%', marginBottom: 'var(--space-6)' }}
                    >
                        Continue with Google
                    </MotionButton>

                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: 'var(--text-sm)' }}>
                        Don't have an account?{' '}
                        <a href="/signup" style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>Sign up</a>
                    </p>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
