'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp, buttonTap } from '../lib/motion';
import { useMotionSafe } from '../lib/motion/hooks';
import { LoadingPulse, MotionButton, StateTransition } from '../lib/motion/components';

const RIOT_GAMES = ['lol', 'tft', 'valorant', 'lor'];

export default function GameIdentityLink({ communityId, user, gameId, squadType }) {
    const [identity, setIdentity] = useState(null);
    const [loading, setLoading] = useState(true);
    const [linking, setLinking] = useState(false);
    const [riotId, setRiotId] = useState('');
    const [region, setRegion] = useState('na');
    const [playerName, setPlayerName] = useState('');
    const [platform, setPlatform] = useState('steam');
    const [error, setError] = useState('');
    const { isReduced } = useMotionSafe();

    const normalizedGameId = gameId?.toLowerCase();
    const isRiotGame = RIOT_GAMES.includes(normalizedGameId);
    const isPubg = normalizedGameId === 'pubg';

    useEffect(() => {
        if (squadType === 'game' && (isRiotGame || isPubg)) {
            fetchIdentity();
        } else {
            setLoading(false);
        }
    }, [communityId, user, squadType, isRiotGame, isPubg]);

    if (squadType !== 'game' || (!isRiotGame && !isPubg)) {
        return null;
    }

    const fetchIdentity = async () => {
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/my-identity`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok && data.hasIdentity) {
                setIdentity(data.identity);
            }
        } catch (err) {
            console.error('Failed to fetch identity');
        } finally {
            setLoading(false);
        }
    };

    const handleLink = async (e) => {
        e.preventDefault();
        setError('');
        setLinking(true);

        try {
            const token = await user.getIdToken();
            const body = isRiotGame
                ? { riotId, region }
                : { playerName, platform };

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/link`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (res.ok) {
                setIdentity(data.identity);
                setRiotId('');
                setPlayerName('');
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError('Failed to link account');
        } finally {
            setLinking(false);
        }
    };

    const handleUnlink = async () => {
        if (!confirm('Are you sure you want to unlink your game account?')) return;

        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/game-identity/${communityId}/unlink`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                setIdentity(null);
            }
        } catch (err) {
            alert('Failed to unlink account');
        }
    };

    const getGameName = () => {
        const names = {
            lol: 'League of Legends',
            tft: 'Teamfight Tactics',
            valorant: 'VALORANT',
            lor: 'Legends of Runeterra',
            pubg: 'PUBG'
        };
        return names[normalizedGameId] || normalizedGameId?.toUpperCase();
    };

    if (loading) {
        return (
            <LoadingPulse isLoading={true}>
                <div style={{ padding: '20px', background: '#f8f9fa', borderRadius: '10px', marginTop: '20px' }}>
                    <p style={{ color: '#666', margin: 0 }}>Loading game identity...</p>
                </div>
            </LoadingPulse>
        );
    }

    if (identity) {
        return (
            <motion.div
                variants={fadeUp}
                initial={isReduced ? false : 'hidden'}
                animate="visible"
                style={{ padding: '20px', background: '#f8f9fa', borderRadius: '10px', marginTop: '20px' }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0 }}>🎮 Your {getGameName()} Account</h3>
                    <MotionButton
                        onClick={handleUnlink}
                        style={{ padding: '6px 14px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
                    >
                        Unlink
                    </MotionButton>
                </div>
                <motion.div
                    initial={isReduced ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    style={{ background: '#fff', padding: '16px', borderRadius: '8px' }}
                >
                    <p style={{ margin: '0 0 6px', fontWeight: 500 }}>
                        {identity.gamePlayerName}
                        {identity.region && <span style={{ color: '#666', fontWeight: 400 }}> ({identity.region.toUpperCase()})</span>}
                        {identity.platform && <span style={{ color: '#666', fontWeight: 400 }}> ({identity.platform})</span>}
                    </p>
                    <p style={{ margin: '0', fontSize: '13px', color: '#666' }}>
                        <StateTransition state={identity.verified ? 'verified' : 'pending'}>
                            {identity.verified ? '✓ Verified' : '○ Pending'}
                        </StateTransition>
                        {identity.verifiedAt && ` on ${new Date(identity.verifiedAt).toLocaleDateString()}`}
                    </p>
                </motion.div>
            </motion.div>
        );
    }

    return (
        <motion.div
            variants={fadeUp}
            initial={isReduced ? false : 'hidden'}
            animate="visible"
            style={{ padding: '20px', background: '#f8f9fa', borderRadius: '10px', marginTop: '20px' }}
        >
            <h3 style={{ margin: '0 0 12px' }}>🔗 Link Your {getGameName()} Account</h3>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>
                {isRiotGame
                    ? 'Enter your Riot ID to verify your account for this squad.'
                    : 'Enter your PUBG name to verify your account for this squad.'}
            </p>

            <AnimatePresence>
                {error && (
                    <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{ color: '#dc3545', marginBottom: '12px' }}
                    >
                        {error}
                    </motion.p>
                )}
            </AnimatePresence>

            <form onSubmit={handleLink} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {isRiotGame ? (
                    <>
                        <input
                            type="text"
                            value={riotId}
                            onChange={(e) => setRiotId(e.target.value)}
                            placeholder="Riot ID (e.g., Player#NA1)"
                            style={{ flex: 1, minWidth: '200px', padding: '12px', border: '1px solid #ddd', borderRadius: '8px' }}
                        />
                        <select
                            value={region}
                            onChange={(e) => setRegion(e.target.value)}
                            style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '8px' }}
                        >
                            <option value="na">NA</option>
                            <option value="euw">EUW</option>
                            <option value="eune">EUNE</option>
                            <option value="kr">KR</option>
                            <option value="jp">JP</option>
                            <option value="br">BR</option>
                            <option value="oce">OCE</option>
                        </select>
                    </>
                ) : (
                    <>
                        <input
                            type="text"
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            placeholder="Your PUBG player name"
                            style={{ flex: 1, minWidth: '200px', padding: '12px', border: '1px solid #ddd', borderRadius: '8px' }}
                        />
                        <select
                            value={platform}
                            onChange={(e) => setPlatform(e.target.value)}
                            style={{ padding: '12px', border: '1px solid #ddd', borderRadius: '8px' }}
                        >
                            <option value="steam">Steam</option>
                            <option value="kakao">Kakao</option>
                            <option value="xbox">Xbox</option>
                            <option value="psn">PlayStation</option>
                        </select>
                    </>
                )}
                <MotionButton
                    type="submit"
                    disabled={linking || (isRiotGame ? !riotId.trim() : !playerName.trim())}
                    style={{
                        padding: '12px 24px',
                        background: linking || (isRiotGame ? !riotId.trim() : !playerName.trim()) ? '#ccc' : '#22c55e',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: linking ? 'not-allowed' : 'pointer',
                        fontWeight: 500
                    }}
                >
                    <StateTransition state={linking ? 'linking' : 'idle'}>
                        {linking ? 'Verifying...' : 'Link Account'}
                    </StateTransition>
                </MotionButton>
            </form>
        </motion.div>
    );
}
