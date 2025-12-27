'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function InvitesPage() {
    const { user, loading: authLoading } = useAuth();
    const [invites, setInvites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const router = useRouter();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }

        const fetchInvites = async () => {
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/invites`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) {
                    setInvites(data.invites || []);
                }
            } catch (err) {
                console.error('Failed to load invites');
            } finally {
                setLoading(false);
            }
        };

        fetchInvites();
    }, [user, authLoading, router]);

    const handleAccept = async (inviteId) => {
        setActionLoading(inviteId);
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/invites/${inviteId}/accept`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setInvites(invites.filter(i => i._id !== inviteId));
                alert(data.message);
            } else {
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to accept invite');
        } finally {
            setActionLoading(null);
        }
    };

    const handleDecline = async (inviteId) => {
        if (!confirm('Are you sure you want to decline this invite?')) return;

        setActionLoading(inviteId);
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/invites/${inviteId}/decline`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) {
                setInvites(invites.filter(i => i._id !== inviteId));
            } else {
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to decline invite');
        } finally {
            setActionLoading(null);
        }
    };

    if (authLoading || loading) {
        return <main style={{ maxWidth: '800px', margin: '50px auto', padding: '20px' }}><p>Loading...</p></main>;
    }

    return (
        <main style={{ maxWidth: '800px', margin: '50px auto', padding: '20px' }}>
            <h1>📩 Squad Invites</h1>

            {invites.length === 0 ? (
                <p style={{ color: '#666' }}>No pending invites</p>
            ) : (
                <ul style={{ listStyle: 'none', padding: 0 }}>
                    {invites.map(invite => (
                        <li key={invite._id} style={{ padding: '15px', border: '1px solid #ddd', marginBottom: '10px', borderRadius: '8px', background: '#f8f9fa' }}>
                            <div style={{ marginBottom: '10px' }}>
                                <strong>@{invite.fromUsername}</strong> invited you to join
                                <h3 style={{ margin: '5px 0' }}>{invite.communityName}</h3>
                                <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>🎮 {invite.gameId}</p>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                    onClick={() => handleAccept(invite._id)}
                                    disabled={actionLoading === invite._id}
                                    style={{ padding: '8px 20px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                                >
                                    ✓ Accept
                                </button>
                                <button
                                    onClick={() => handleDecline(invite._id)}
                                    disabled={actionLoading === invite._id}
                                    style={{ padding: '8px 20px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                                >
                                    ✗ Decline
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <div style={{ marginTop: '30px' }}>
                <a href="/">← Back to Home</a>
            </div>
        </main>
    );
}
