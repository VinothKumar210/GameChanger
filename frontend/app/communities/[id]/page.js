'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { useSocket } from '../../../hooks/useSocket';
import { PageWrapper, StateTransition, MotionButton, LoadingPulse } from '../../../lib/motion/components';
import { SquadHeader, MemberList, InsightsPanel } from '../../../components/dashboard';
import SquadChat from '../../../components/SquadChat';
import GameIdentityLink from '../../../components/GameIdentityLink';
import SquadPreferences from '../../../components/SquadPreferences';

export default function CommunityDetailsPage() {
    const { user, loading: authLoading } = useAuth();
    const params = useParams();
    const router = useRouter();
    const [community, setCommunity] = useState(null);
    const [members, setMembers] = useState([]);
    const [role, setRole] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [inviteError, setInviteError] = useState('');

    const { socket, connected, joinSquad, leaveSquad, sendMessage, markRead } = useSocket(user);

    useEffect(() => {
        if (connected && params.id) {
            joinSquad(params.id);
            markRead(params.id);
        }
        return () => {
            if (connected && params.id) {
                leaveSquad(params.id);
            }
        };
    }, [connected, params.id, joinSquad, leaveSquad, markRead]);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }

        const fetchData = async () => {
            try {
                const token = await user.getIdToken();
                const communityRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const communityData = await communityRes.json();

                if (!communityRes.ok) {
                    setError(communityData.error);
                    setLoading(false);
                    return;
                }

                setCommunity(communityData.community);
                setRole(communityData.role);

                const membersRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/members`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const membersData = await membersRes.json();

                if (membersRes.ok) {
                    setMembers(membersData.members || []);
                }
            } catch (err) {
                setError('Failed to load community');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user, authLoading, params.id, router]);

    useEffect(() => {
        if (!searchQuery || searchQuery.length < 1) {
            setSearchResults([]);
            return;
        }

        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/users/search?q=${searchQuery}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                setSearchResults(data.users || []);
            } catch (err) {
                setSearchResults([]);
            } finally {
                setSearching(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery, user]);

    const handleInvite = async (username) => {
        setInviteError('');
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/invite`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ username })
            });
            const data = await res.json();

            if (res.ok) {
                setSearchQuery('');
                setSearchResults([]);
                const membersRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/members`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const membersData = await membersRes.json();
                if (membersRes.ok) {
                    setMembers(membersData.members || []);
                }
                alert(data.message);
            } else {
                setInviteError(data.error);
            }
        } catch (err) {
            setInviteError('Failed to invite user');
        }
    };

    const handleLeave = async () => {
        if (!confirm('Are you sure you want to leave this squad?')) return;
        setActionLoading(true);
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/leave`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                router.push('/communities');
            } else {
                const data = await res.json();
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to leave squad');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to DELETE this squad? This cannot be undone.')) return;
        setActionLoading(true);
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                router.push('/communities');
            } else {
                const data = await res.json();
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to delete squad');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRoleChange = async (targetUserId, newRole) => {
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/members/${targetUserId}`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: newRole })
            });
            if (res.ok) {
                setMembers(members.map(m => m.userId === targetUserId ? { ...m, role: newRole } : m));
            } else {
                const data = await res.json();
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to update role');
        }
    };

    const handleKick = async (targetUserId) => {
        if (!confirm('Are you sure you want to remove this player?')) return;
        try {
            const token = await user.getIdToken();
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/communities/${params.id}/members/${targetUserId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setMembers(members.filter(m => m.userId !== targetUserId));
            } else {
                const data = await res.json();
                alert(data.error);
            }
        } catch (err) {
            alert('Failed to remove player');
        }
    };

    const canInvite = role === 'leader' || role === 'captain';

    if (authLoading || loading) {
        return (
            <main style={{ maxWidth: '900px', margin: '50px auto', padding: '20px' }}>
                <LoadingPulse isLoading={true}>
                    <div style={{ padding: '40px', textAlign: 'center' }}>
                        <p>Loading squad...</p>
                    </div>
                </LoadingPulse>
            </main>
        );
    }

    if (error) {
        return (
            <PageWrapper>
                <main style={{ maxWidth: '900px', margin: '50px auto', padding: '20px' }}>
                    <p style={{ color: '#dc3545' }}>{error}</p>
                    <a href="/communities">← Back to Squads</a>
                </main>
            </PageWrapper>
        );
    }

    return (
        <PageWrapper>
            <main style={{ maxWidth: '900px', margin: '50px auto', padding: '20px' }}>
                <SquadHeader
                    community={community}
                    role={role}
                    memberCount={members.length}
                />

                {canInvite && (
                    <div style={{ marginBottom: '24px', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
                        <h3 style={{ marginTop: 0 }}>Invite Player</h3>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value.toLowerCase())}
                            placeholder="Search by username..."
                            style={{ width: '100%', padding: '10px', marginBottom: '10px', borderRadius: '6px', border: '1px solid #ddd' }}
                        />
                        {inviteError && <p style={{ color: '#dc3545', fontSize: '14px' }}>{inviteError}</p>}
                        {searching && <p style={{ fontSize: '14px', color: '#666' }}>Searching...</p>}
                        {searchResults.length > 0 && (
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                {searchResults.map(u => (
                                    <li key={u.firebaseUid} style={{ padding: '10px', border: '1px solid #ddd', marginBottom: '5px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'white' }}>
                                        <span>
                                            <strong>@{u.username}</strong>
                                            {u.nickname && <span style={{ color: '#666', marginLeft: '10px' }}>{u.nickname}</span>}
                                        </span>
                                        <MotionButton
                                            onClick={() => handleInvite(u.username)}
                                            style={{ padding: '6px 16px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                                        >
                                            Invite
                                        </MotionButton>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {community.inviteCode && (
                            <div style={{ marginTop: '16px', padding: '12px', background: 'white', borderRadius: '6px', border: '1px solid #ddd' }}>
                                <strong>Invite Code:</strong>{' '}
                                <code style={{ fontSize: '16px', letterSpacing: '2px', background: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>
                                    {community.inviteCode}
                                </code>
                            </div>
                        )}
                    </div>
                )}

                <MemberList
                    members={members}
                    currentUserId={user.uid}
                    role={role}
                    onRoleChange={handleRoleChange}
                    onKick={handleKick}
                />

                <InsightsPanel
                    communityId={params.id}
                    user={user}
                    gameId={community?.gameId}
                    squadType={community?.type}
                />

                <GameIdentityLink
                    communityId={params.id}
                    user={user}
                    gameId={community?.gameId}
                    squadType={community?.type}
                />

                <SquadChat
                    communityId={params.id}
                    user={user}
                    socket={socket}
                    connected={connected}
                    sendMessage={sendMessage}
                />

                <SquadPreferences
                    communityId={params.id}
                    user={user}
                />

                <div style={{ borderTop: '1px solid #ddd', paddingTop: '20px', marginTop: '24px' }}>
                    <MotionButton
                        onClick={handleLeave}
                        disabled={actionLoading}
                        style={{ padding: '10px 20px', background: '#dc3545', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', marginRight: '10px' }}
                    >
                        {role === 'leader' ? (members.length === 1 ? 'Leave & Disband' : 'Leave (Transfer Leadership)') : 'Leave Squad'}
                    </MotionButton>

                    {role === 'leader' && (
                        <MotionButton
                            onClick={handleDelete}
                            disabled={actionLoading}
                            style={{ padding: '10px 20px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                        >
                            Disband Squad
                        </MotionButton>
                    )}
                </div>

                <div style={{ marginTop: '24px' }}>
                    <a href="/communities">← Back to Squads</a>
                </div>
            </main>
        </PageWrapper>
    );
}
