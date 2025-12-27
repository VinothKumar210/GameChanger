'use client';

import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp } from '../../lib/motion';
import { useMotionSafe } from '../../lib/motion/hooks';
import { PageWrapper, MotionButton } from '../../lib/motion/components';

const friendlyErrors = {
    'auth/email-already-in-use': 'An account with this email already exists. Try logging in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
    'auth/popup-closed-by-user': 'Sign-up was cancelled. Please try again.'
};

const getFriendlyError = (error) => {
    const code = error?.code || '';
    return friendlyErrors[code] || error?.message || 'Something went wrong. Please try again.';
};

export default function SignupPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signup, loginWithGoogle } = useAuth();
    const router = useRouter();
    const { isReduced } = useMotionSafe();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords don\'t match. Please check and try again.');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }

        setLoading(true);

        try {
            await signup(email, password);
            router.push('/');
        } catch (err) {
            setError(getFriendlyError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleSignup = async () => {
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
                    <h1 style={{ marginBottom: 'var(--space-2)' }}>Create account</h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-6)' }}>
                        Join GameChanger and build your squad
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

                        <div style={{ marginBottom: 'var(--space-4)' }}>
                            <label htmlFor="password" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Password
                            </label>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                                placeholder="At least 6 characters"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <div style={{ marginBottom: 'var(--space-5)' }}>
                            <label htmlFor="confirmPassword" style={{ display: 'block', marginBottom: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                                Confirm Password
                            </label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                placeholder="Re-enter your password"
                                style={{ width: '100%' }}
                            />
                        </div>

                        <MotionButton
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary"
                            style={{ width: '100%', marginBottom: 'var(--space-3)' }}
                        >
                            {loading ? 'Creating account...' : 'Create Account'}
                        </MotionButton>
                    </form>

                    <div style={{ position: 'relative', margin: 'var(--space-5) 0', textAlign: 'center' }}>
                        <span style={{ background: 'var(--bg-primary)', padding: '0 var(--space-3)', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                            or
                        </span>
                        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'var(--border-subtle)', zIndex: -1 }} />
                    </div>

                    <MotionButton
                        onClick={handleGoogleSignup}
                        disabled={loading}
                        className="btn btn-secondary"
                        style={{ width: '100%', marginBottom: 'var(--space-6)' }}
                    >
                        Continue with Google
                    </MotionButton>

                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: 'var(--text-sm)' }}>
                        Already have an account?{' '}
                        <a href="/login" style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>Sign in</a>
                    </p>
                </motion.div>
            </main>
        </PageWrapper>
    );
}
