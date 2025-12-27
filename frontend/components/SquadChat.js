'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fadeUp, staggerItem, buttonTap } from '../lib/motion';
import { useMotionSafe } from '../lib/motion/hooks';
import { MotionButton, LoadingPulse, StateTransition } from '../lib/motion/components';

const messageVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 0.2, ease: [0, 0, 0.2, 1] }
    },
    exit: {
        opacity: 0,
        scale: 0.95,
        transition: { duration: 0.1 }
    }
};

export default function SquadChat({ communityId, user, socket, connected, sendMessage }) {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const containerRef = useRef(null);
    const bottomRef = useRef(null);
    const isNearBottomRef = useRef(true);
    const { isReduced } = useMotionSafe();

    const checkIfNearBottom = useCallback(() => {
        if (!containerRef.current) return true;
        const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
        return scrollHeight - scrollTop - clientHeight < 100;
    }, []);

    const scrollToBottom = useCallback((force = false) => {
        if (force || isNearBottomRef.current) {
            bottomRef.current?.scrollIntoView({
                behavior: isReduced ? 'auto' : 'smooth',
                block: 'end'
            });
        }
    }, [isReduced]);

    const handleScroll = useCallback(() => {
        isNearBottomRef.current = checkIfNearBottom();
    }, [checkIfNearBottom]);

    useEffect(() => {
        if (!user || !communityId) return;

        const fetchMessages = async () => {
            try {
                const token = await user.getIdToken();
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/messages/${communityId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setMessages(data.messages || []);
                    requestAnimationFrame(() => scrollToBottom(true));
                }
            } catch (err) {
                console.error('Failed to fetch messages');
            } finally {
                setLoading(false);
            }
        };

        fetchMessages();
    }, [user, communityId, scrollToBottom]);

    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (message) => {
            if (message.communityId === communityId) {
                setMessages(prev => [...prev, message]);
                requestAnimationFrame(() => scrollToBottom());
            }
        };

        socket.on('new_message', handleNewMessage);

        return () => {
            socket.off('new_message', handleNewMessage);
        };
    }, [socket, communityId, scrollToBottom]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !connected || sending) return;

        setSending(true);
        const messageContent = newMessage.trim();
        setNewMessage('');

        sendMessage(communityId, messageContent);

        setTimeout(() => setSending(false), 100);
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (date) => {
        const d = new Date(date);
        const today = new Date();
        if (d.toDateString() === today.toDateString()) return 'Today';
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
        return d.toLocaleDateString();
    };

    const groupedMessages = messages.reduce((groups, msg) => {
        const dateKey = formatDate(msg.createdAt);
        if (!groups[dateKey]) groups[dateKey] = [];
        groups[dateKey].push(msg);
        return groups;
    }, {});

    return (
        <motion.div
            initial={isReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            style={{
                border: '1px solid #eee',
                borderRadius: '12px',
                overflow: 'hidden',
                marginTop: '24px',
                background: 'white'
            }}
        >
            <div style={{
                background: '#fafafa',
                padding: '12px 16px',
                borderBottom: '1px solid #eee',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                <strong>💬 Conversation</strong>
                <StateTransition state={connected ? 'connected' : 'disconnected'}>
                    <span style={{
                        fontSize: '12px',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        background: connected ? '#e8f5e9' : '#ffebee',
                        color: connected ? '#2e7d32' : '#c62828'
                    }}>
                        {connected ? '● Live' : '○ Offline'}
                    </span>
                </StateTransition>
            </div>

            <div
                ref={containerRef}
                onScroll={handleScroll}
                style={{
                    height: '350px',
                    overflowY: 'auto',
                    padding: '16px',
                    scrollBehavior: isReduced ? 'auto' : 'smooth'
                }}
            >
                <StateTransition state={loading ? 'loading' : 'loaded'}>
                    {loading ? (
                        <LoadingPulse isLoading={true}>
                            <p style={{ textAlign: 'center', color: '#888' }}>Loading messages...</p>
                        </LoadingPulse>
                    ) : messages.length === 0 ? (
                        <motion.p
                            initial={isReduced ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            style={{ textAlign: 'center', color: '#888', marginTop: '60px' }}
                        >
                            No messages yet. Start the conversation!
                        </motion.p>
                    ) : (
                        Object.entries(groupedMessages).map(([date, msgs]) => (
                            <div key={date}>
                                <div style={{
                                    textAlign: 'center',
                                    margin: '16px 0 12px',
                                    color: '#888',
                                    fontSize: '12px'
                                }}>
                                    {date}
                                </div>
                                <AnimatePresence mode="popLayout">
                                    {msgs.map((msg) => (
                                        <motion.div
                                            key={msg._id}
                                            layout={!isReduced}
                                            variants={messageVariants}
                                            initial={isReduced ? false : 'hidden'}
                                            animate="visible"
                                            exit="exit"
                                            style={{
                                                marginBottom: '10px',
                                                padding: '10px 14px',
                                                background: msg.isBot
                                                    ? '#fffde7'
                                                    : msg.authorId === user.uid
                                                        ? '#e3f2fd'
                                                        : '#f5f5f5',
                                                borderRadius: '10px',
                                                maxWidth: msg.isBot ? '85%' : '75%',
                                                marginLeft: msg.isBot ? '0' : msg.authorId === user.uid ? 'auto' : '0',
                                                borderLeft: msg.isBot ? '3px solid #ffc107' : 'none'
                                            }}
                                        >
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                marginBottom: '4px',
                                                alignItems: 'center'
                                            }}>
                                                <strong style={{
                                                    fontSize: '13px',
                                                    color: msg.isBot ? '#f57c00' : '#333'
                                                }}>
                                                    {msg.isBot ? '🤖 GameBot' : `@${msg.authorUsername}`}
                                                    {!msg.isBot && msg.authorNickname && (
                                                        <span style={{ fontWeight: 'normal', color: '#888', marginLeft: '4px' }}>
                                                            ({msg.authorNickname})
                                                        </span>
                                                    )}
                                                </strong>
                                                <span style={{ fontSize: '11px', color: '#aaa' }}>
                                                    {formatTime(msg.createdAt)}
                                                </span>
                                            </div>
                                            <p style={{
                                                margin: 0,
                                                wordBreak: 'break-word',
                                                whiteSpace: 'pre-line',
                                                lineHeight: 1.5
                                            }}>
                                                {msg.content}
                                            </p>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        ))
                    )}
                </StateTransition>
                <div ref={bottomRef} style={{ height: 1 }} />
            </div>

            <form onSubmit={handleSubmit} style={{
                display: 'flex',
                borderTop: '1px solid #eee',
                background: '#fafafa'
            }}>
                <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={connected ? "Type a message..." : "Reconnecting..."}
                    disabled={!connected}
                    maxLength={2000}
                    style={{
                        flex: 1,
                        padding: '14px 16px',
                        border: 'none',
                        outline: 'none',
                        fontSize: '14px',
                        background: 'transparent'
                    }}
                />
                <MotionButton
                    type="submit"
                    disabled={!connected || !newMessage.trim() || sending}
                    style={{
                        padding: '14px 24px',
                        background: connected && newMessage.trim() && !sending ? '#0070f3' : '#ccc',
                        color: 'white',
                        border: 'none',
                        cursor: connected && newMessage.trim() && !sending ? 'pointer' : 'not-allowed',
                        fontWeight: 500
                    }}
                >
                    Send
                </MotionButton>
            </form>
        </motion.div>
    );
}
