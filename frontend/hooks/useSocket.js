'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useSocket(user) {
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const socketRef = useRef(null);

    useEffect(() => {
        if (!user) return;

        const initSocket = async () => {
            const token = await user.getIdToken();

            const newSocket = io(process.env.NEXT_PUBLIC_API_URL, {
                auth: { token }
            });

            newSocket.on('connect', () => {
                setConnected(true);
            });

            newSocket.on('disconnect', () => {
                setConnected(false);
            });

            newSocket.on('error', (data) => {
                console.error('Socket error:', data.message);
            });

            socketRef.current = newSocket;
            setSocket(newSocket);
        };

        initSocket();

        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, [user]);

    const joinSquad = useCallback((communityId) => {
        if (socketRef.current) {
            socketRef.current.emit('join_squad', communityId);
        }
    }, []);

    const leaveSquad = useCallback((communityId) => {
        if (socketRef.current) {
            socketRef.current.emit('leave_squad', communityId);
        }
    }, []);

    const sendMessage = useCallback((communityId, content) => {
        if (socketRef.current) {
            socketRef.current.emit('send_message', { communityId, content });
        }
    }, []);

    const markRead = useCallback((communityId) => {
        if (socketRef.current) {
            socketRef.current.emit('mark_read', communityId);
        }
    }, []);

    return {
        socket,
        connected,
        joinSquad,
        leaveSquad,
        sendMessage,
        markRead
    };
}
