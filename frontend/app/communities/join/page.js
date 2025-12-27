'use client';

import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function JoinCommunityPage() {
    const { user } = useAuth();
    const [inviteCode, setInviteCode] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!inviteCode.trim()) {
            setError('Invite code is required');
            return;
        }

        setLoading(true);

        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/join`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ inviteCode })
            });

            const data = await res.json();

            if (res.ok) {
                router.push(`/communities/${data.community._id}`);
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError('Failed to join community');
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return <main style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}><p>Please log in to join a community.</p></main>;
    }

    return (
        <main style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}>
            <h1>Join Community</h1>

            {error && <p style={{ color: 'red' }}>{error}</p>}

            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '15px' }}>
                    <label htmlFor="inviteCode">Invite Code</label>
                    <input
                        id="inviteCode"
                        type="text"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                        required
                        placeholder="Enter 8-character invite code"
                        maxLength={8}
                        style={{ width: '100%', padding: '10px', marginTop: '5px', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '18px' }}
                    />
                </div>

                <button type="submit" disabled={loading} style={{ width: '100%', padding: '12px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
                    {loading ? 'Joining...' : 'Join Community'}
                </button>
            </form>

            <div style={{ marginTop: '20px' }}>
                <a href="/communities">← Back to Communities</a>
            </div>
        </main>
    );
}
