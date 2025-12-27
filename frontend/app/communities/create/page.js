'use client';

import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function CreateCommunityPage() {
    const { user } = useAuth();
    const router = useRouter();

    const [step, setStep] = useState(1);
    const [squadType, setSquadType] = useState('');
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [gameId, setGameId] = useState('');
    const [playerName, setPlayerName] = useState('');
    const [riotId, setRiotId] = useState('');
    const [region, setRegion] = useState('na');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isRiotGame = gameId === 'lol' || gameId === 'tft';

    const handleTypeSelect = (type) => {
        setSquadType(type);
        setError('');
        if (type === 'general') {
            setStep(3);
        } else {
            setStep(2);
        }
    };

    const handleGameSelect = () => {
        if (!gameId) {
            setError('Please select a game');
            return;
        }
        setError('');
        setStep(3);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!name.trim()) {
            setError('Name is required');
            return;
        }

        if (squadType === 'game') {
            if (gameId === 'pubg' && !playerName.trim()) {
                setError('Your PUBG in-game name is required');
                return;
            }
            if (isRiotGame && !riotId.trim()) {
                setError('Your Riot ID is required');
                return;
            }
            if (isRiotGame && !riotId.includes('#')) {
                setError('Riot ID must include # (e.g., Player#NA1)');
                return;
            }
        }

        setLoading(true);

        try {
            const token = await user.getIdToken();
            const body = {
                name,
                description,
                type: squadType
            };

            if (squadType === 'game') {
                body.gameId = gameId;

                if (gameId === 'pubg') {
                    body.playerName = playerName;
                } else if (isRiotGame) {
                    body.riotId = riotId;
                    body.region = region;
                }
            }

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (res.ok) {
                router.push(`/communities/${data.community._id}`);
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError('Failed to create squad');
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return <main style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}><p>Please log in to create a squad.</p></main>;
    }

    return (
        <main style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}>
            <h1>Create Squad</h1>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                {[1, 2, 3].map(s => (
                    <div
                        key={s}
                        style={{
                            flex: 1,
                            height: '4px',
                            background: step >= s ? '#0070f3' : '#ddd',
                            borderRadius: '2px'
                        }}
                    />
                ))}
            </div>

            {error && <p style={{ color: '#dc3545', marginBottom: '15px' }}>{error}</p>}

            {step === 1 && (
                <div>
                    <h2 style={{ marginBottom: '20px' }}>Step 1: Select Squad Type</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <button
                            onClick={() => handleTypeSelect('game')}
                            style={{
                                padding: '20px',
                                border: '2px solid #0070f3',
                                borderRadius: '8px',
                                background: '#f0f7ff',
                                cursor: 'pointer',
                                textAlign: 'left'
                            }}
                        >
                            <strong>🎮 Game Squad</strong>
                            <p style={{ margin: '10px 0 0', color: '#666', fontSize: '14px' }}>
                                Create a squad for a specific game. Members can link their game accounts and see each other's stats.
                            </p>
                        </button>
                        <button
                            onClick={() => handleTypeSelect('general')}
                            style={{
                                padding: '20px',
                                border: '2px solid #28a745',
                                borderRadius: '8px',
                                background: '#f0fff4',
                                cursor: 'pointer',
                                textAlign: 'left'
                            }}
                        >
                            <strong>👥 General Squad</strong>
                            <p style={{ margin: '10px 0 0', color: '#666', fontSize: '14px' }}>
                                Create a general-purpose squad for any group. No game linking required.
                            </p>
                        </button>
                    </div>
                </div>
            )}

            {step === 2 && squadType === 'game' && (
                <div>
                    <h2 style={{ marginBottom: '20px' }}>Step 2: Select Game</h2>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Game *</label>
                        <select
                            value={gameId}
                            onChange={(e) => setGameId(e.target.value)}
                            style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                        >
                            <option value="">Select a game...</option>
                            <option value="lol">League of Legends</option>
                            <option value="tft">Teamfight Tactics</option>
                            <option value="pubg">PUBG</option>
                        </select>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            onClick={() => setStep(1)}
                            style={{ flex: 1, padding: '12px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                        >
                            ← Back
                        </button>
                        <button
                            onClick={handleGameSelect}
                            style={{ flex: 1, padding: '12px', background: '#0070f3', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                        >
                            Next →
                        </button>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div>
                    <h2 style={{ marginBottom: '20px' }}>
                        {squadType === 'game' ? 'Step 3: Squad Details & Verification' : 'Step 2: Squad Details'}
                    </h2>
                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: '15px' }}>
                            <label>Squad Name *</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                maxLength={100}
                                placeholder="Enter squad name"
                                style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                            />
                        </div>

                        <div style={{ marginBottom: '15px' }}>
                            <label>Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                maxLength={500}
                                rows={3}
                                placeholder="Optional description"
                                style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                            />
                        </div>

                        {squadType === 'game' && (
                            <>
                                <div style={{ padding: '15px', background: '#fff3cd', borderRadius: '5px', marginBottom: '15px' }}>
                                    <strong>⚠️ Verification Required</strong>
                                    <p style={{ margin: '5px 0 0', fontSize: '14px' }}>
                                        You must verify your {gameId === 'lol' ? 'League of Legends' : gameId === 'tft' ? 'TFT' : 'PUBG'} account to create this squad.
                                    </p>
                                </div>

                                {gameId === 'pubg' && (
                                    <div style={{ marginBottom: '15px' }}>
                                        <label>Your PUBG In-Game Name *</label>
                                        <input
                                            type="text"
                                            value={playerName}
                                            onChange={(e) => setPlayerName(e.target.value)}
                                            required
                                            placeholder="Enter your PUBG name"
                                            style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                                        />
                                    </div>
                                )}

                                {isRiotGame && (
                                    <>
                                        <div style={{ marginBottom: '15px' }}>
                                            <label>Your Riot ID *</label>
                                            <input
                                                type="text"
                                                value={riotId}
                                                onChange={(e) => setRiotId(e.target.value)}
                                                required
                                                placeholder="GameName#TAG (e.g., Faker#KR1)"
                                                style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                                            />
                                            <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                                                Format: YourName#TAG (find this in your Riot account settings)
                                            </p>
                                        </div>
                                        <div style={{ marginBottom: '15px' }}>
                                            <label>Region *</label>
                                            <select
                                                value={region}
                                                onChange={(e) => setRegion(e.target.value)}
                                                style={{ width: '100%', padding: '12px', marginTop: '5px', borderRadius: '5px', border: '1px solid #ddd' }}
                                            >
                                                <option value="na">NA (North America)</option>
                                                <option value="euw">EUW (Europe West)</option>
                                                <option value="eune">EUNE (Europe Nordic)</option>
                                                <option value="kr">KR (Korea)</option>
                                                <option value="jp">JP (Japan)</option>
                                                <option value="br">BR (Brazil)</option>
                                                <option value="oce">OCE (Oceania)</option>
                                            </select>
                                        </div>
                                    </>
                                )}
                            </>
                        )}

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setStep(squadType === 'game' ? 2 : 1)}
                                style={{ flex: 1, padding: '12px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                            >
                                ← Back
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                style={{ flex: 1, padding: '12px', background: loading ? '#ccc' : '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                            >
                                {loading ? 'Creating...' : 'Create Squad'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div style={{ marginTop: '30px' }}>
                <a href="/communities">← Back to My Squads</a>
            </div>
        </main>
    );
}
