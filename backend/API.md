# GameChanger Backend API Contract

> **Version**: 1.0.0  
> **Status**: FROZEN  
> **Base URL**: `/api`

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                          EXPRESS APP                            │
├─────────────────────────────────────────────────────────────────┤
│  Middleware: CORS → JSON → Rate Limiter → Auth → Routes        │
├──────────┬──────────┬──────────┬──────────┬──────────┬──────────┤
│   Auth   │ Squads   │  Users   │ Invites  │ Messages │  Health  │
│  Routes  │  Routes  │  Routes  │  Routes  │  Routes  │  Routes  │
├──────────┴──────────┴──────────┴──────────┴──────────┴──────────┤
│                         Game Identity                           │
│              (Riot: LoL, TFT | PUBG integration)               │
├─────────────────────────────────────────────────────────────────┤
│                          SERVICES                               │
│   RiotAPI │ PubgAPI │ InsightEngine │ NotificationEngine │ Bot │
├─────────────────────────────────────────────────────────────────┤
│                          DATA LAYER                             │
│                    MongoDB Atlas + Redis                        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        SOCKET.IO                                │
│   Events: join_squad │ leave_squad │ send_message │ mark_read  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Standard Error Format

All errors follow this structure:

```json
{
  "error": "Human-readable error message"
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (no/invalid token) |
| 403 | Forbidden (no permission) |
| 404 | Not Found |
| 429 | Rate Limited |
| 500 | Internal Server Error |

### Rate Limit Headers

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1703678400
```

---

## Authentication

All protected endpoints require:
```
Authorization: Bearer <firebase-id-token>
```

---

## REST API Endpoints

### Auth (`/api/auth`)

#### POST `/api/auth/sync`
Sync Firebase user to backend database.

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "user": {
    "_id": "...",
    "firebaseUid": "...",
    "email": "user@example.com",
    "username": "player123",
    "profileComplete": true
  }
}
```

---

### Users (`/api/users`)

#### GET `/api/users/me`
Get current user profile.

**Response (200):**
```json
{
  "user": {
    "_id": "...",
    "firebaseUid": "...",
    "email": "...",
    "username": "player123",
    "nickname": "Pro Player",
    "profileComplete": true,
    "createdAt": "..."
  }
}
```

#### PUT `/api/users/profile`
Update user profile.

**Request:**
```json
{
  "username": "newname",
  "nickname": "Display Name"
}
```

**Response (200):**
```json
{
  "user": { ... }
}
```

#### GET `/api/users/search?q=`
Search users by username.

**Response (200):**
```json
{
  "users": [
    { "_id": "...", "username": "...", "nickname": "..." }
  ]
}
```

---

### Squads (`/api/communities`)

#### GET `/api/communities`
Get user's squads.

**Response (200):**
```json
{
  "communities": [
    {
      "_id": "...",
      "name": "Pro Squad",
      "type": "game",
      "gameId": "lol",
      "memberCount": 5,
      "role": "leader"
    }
  ]
}
```

#### POST `/api/communities`
Create a new squad.

**Request (General Squad):**
```json
{
  "name": "My Squad",
  "description": "A cool squad"
}
```

**Request (Game Squad):**
```json
{
  "name": "LoL Squad",
  "description": "...",
  "type": "game",
  "gameId": "lol",
  "riotId": "Player#TAG",
  "region": "na1"
}
```

**Response (201):**
```json
{
  "community": { ... }
}
```

#### GET `/api/communities/:id`
Get squad details.

**Response (200):**
```json
{
  "community": {
    "_id": "...",
    "name": "...",
    "type": "game",
    "gameId": "lol",
    "creatorId": "...",
    "inviteCode": "abc123"
  },
  "membership": {
    "role": "leader",
    "joinedAt": "..."
  },
  "members": [
    { "userId": "...", "username": "...", "role": "leader" }
  ]
}
```

#### PUT `/api/communities/:id`
Update squad (leader only).

**Request:**
```json
{
  "name": "New Name",
  "description": "New description"
}
```

#### DELETE `/api/communities/:id`
Delete squad (leader only).

#### POST `/api/communities/:id/leave`
Leave a squad.

#### PUT `/api/communities/:id/members/:userId/role`
Change member role (leader only).

**Request:**
```json
{
  "role": "captain"
}
```

#### DELETE `/api/communities/:id/members/:userId`
Remove member (leader/captain).

#### GET `/api/communities/:id/preferences`
Get user's preferences for squad.

**Response (200):**
```json
{
  "preferences": {
    "showStatsToSquad": true,
    "notifyStatChanges": true,
    "notifySquadActivity": true
  }
}
```

#### PUT `/api/communities/:id/preferences`
Update preferences.

**Request:**
```json
{
  "showStatsToSquad": false
}
```

---

### Invites (`/api/invites`)

#### POST `/api/invites`
Send invite (leader/captain).

**Request:**
```json
{
  "communityId": "...",
  "toUserId": "..."
}
```

#### GET `/api/invites/pending`
Get pending invites for current user.

#### POST `/api/invites/:id/accept`
Accept invite.

#### POST `/api/invites/:id/decline`
Decline invite.

#### POST `/api/communities/join/:inviteCode`
Join via invite code.

---

### Game Identity (`/api/game-identity`)

#### GET `/api/game-identity/:communityId`
Get user's game identity for squad.

**Response (200):**
```json
{
  "identity": {
    "gameId": "lol",
    "gamePlayerName": "Player#TAG",
    "puuid": "...",
    "region": "na1",
    "stats": { ... },
    "lastRefreshed": "..."
  }
}
```

#### POST `/api/game-identity/:communityId/link`
Link game account.

**Request (Riot):**
```json
{
  "riotId": "Player#TAG",
  "region": "na1"
}
```

#### DELETE `/api/game-identity/:communityId`
Unlink game account.

#### POST `/api/game-identity/:communityId/refresh-stats`
Refresh stats (5 min cooldown).

**Response (200):**
```json
{
  "stats": { ... },
  "refreshedAt": "...",
  "nextRefreshAvailable": "..."
}
```

**Response (429):**
```json
{
  "error": "Cooldown active",
  "retryAfter": 180
}
```

#### GET `/api/game-identity/:communityId/dashboard`
Get squad dashboard with all members' stats.

**Response (200):**
```json
{
  "members": [
    {
      "userId": "...",
      "username": "...",
      "role": "leader",
      "gamePlayerName": "Player#TAG",
      "stats": { ... },
      "statsHidden": false
    }
  ],
  "insights": [
    {
      "type": "ranking",
      "label": "🏆 Top Rank: @player (Gold II)"
    }
  ],
  "lastRefreshed": "...",
  "cachedAt": "..."
}
```

---

### Notifications (`/api/notifications`)

#### GET `/api/notifications`
Get user's notifications.

**Response (200):**
```json
{
  "notifications": [
    {
      "_id": "...",
      "type": "invite",
      "message": "You were invited to Pro Squad",
      "read": false,
      "createdAt": "..."
    }
  ]
}
```

#### POST `/api/notifications/mark-read`
Mark all as read.

---

### Messages (`/api/messages`)

#### GET `/api/messages/:communityId`
Get squad messages (REST fallback).

**Query:** `?before=<timestamp>&limit=50`

**Response (200):**
```json
{
  "messages": [
    {
      "_id": "...",
      "authorId": "...",
      "authorUsername": "player1",
      "content": "Hello!",
      "isBot": false,
      "createdAt": "..."
    }
  ]
}
```

#### GET `/api/messages/:communityId/unread`
Get unread count.

---

### Health (`/api/health`)

#### GET `/api/health`
Full health check.

**Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "...",
  "uptime": 12345,
  "dependencies": {
    "mongodb": { "status": "healthy" },
    "redis": { "status": "healthy" },
    "riotApi": { "status": "healthy", "circuit": "CLOSED" }
  }
}
```

#### GET `/api/health/ready`
Readiness probe.

#### GET `/api/health/live`
Liveness probe.

---

## Socket.IO Events

### Connection
```javascript
const socket = io(API_URL, {
  auth: { token: firebaseIdToken }
});
```

### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `join_squad` | `communityId` | Join squad room |
| `leave_squad` | `communityId` | Leave squad room |
| `send_message` | `{ communityId, content }` | Send message |
| `mark_read` | `communityId` | Mark messages read |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `new_message` | `{ _id, communityId, authorId, authorUsername, content, isBot, createdAt }` | New message received |
| `error` | `{ message }` | Error occurred |

### Bot Commands (via `send_message`)

| Command | Description |
|---------|-------------|
| `/stats @username` | Show member's stats |
| `/top` | Show top performers |
| `/rankings` | Show squad leaderboard |

Bot responses appear as messages with `isBot: true`.

---

## Data Models

### User
```javascript
{
  firebaseUid: String (unique),
  email: String (unique),
  username: String (unique, 3-20 chars),
  nickname: String (optional),
  profileComplete: Boolean
}
```

### Community (Squad)
```javascript
{
  name: String,
  description: String,
  type: "general" | "game",
  gameId: "lol" | "tft" | "pubg" (if game),
  creatorId: String,
  inviteCode: String (unique)
}
```

### Membership
```javascript
{
  userId: String,
  communityId: ObjectId,
  role: "leader" | "captain" | "player",
  preferences: {
    showStatsToSquad: Boolean,
    notifyStatChanges: Boolean,
    notifySquadActivity: Boolean
  }
}
```

### GameIdentity
```javascript
{
  userId: String,
  communityId: ObjectId,
  gameId: String,
  gameAccountId: String,
  gamePlayerName: String,
  puuid: String (Riot),
  region: String,
  stats: Mixed,
  lastRefreshed: Date
}
```

### Message
```javascript
{
  communityId: ObjectId,
  authorId: String,
  content: String (max 2000),
  isBot: Boolean
}
```

### Notification
```javascript
{
  userId: String,
  type: "invite" | "new_top_performer" | "rank_change" | "member_joined" | "leader_change",
  message: String,
  reason: String,
  read: Boolean,
  dedupeKey: String
}
```

### Invite
```javascript
{
  communityId: ObjectId,
  fromUserId: String,
  toUserId: String,
  status: "pending" | "accepted" | "declined" | "expired"
}
```

---

## Redis Usage

| Key Pattern | Purpose | TTL |
|-------------|---------|-----|
| `dashboard:<communityId>` | Cached dashboard data | 5 min |
| `insights:<communityId>` | Cached insights | 5 min |
| `ratelimit:*` | Rate limit counters | 60s-300s |
| `riot:circuit:state` | Circuit breaker state | 70s |
| `notif:dedupe:*` | Notification deduplication | 24h |

---

## Frontend Integration Guide

### API Client Setup
```javascript
const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function apiCall(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    }
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || 'Request failed');
  }
  return res.json();
}
```

### Socket.IO Setup
```javascript
import { io } from 'socket.io-client';

const socket = io(API_URL, {
  auth: { token: await auth.currentUser.getIdToken() }
});

socket.on('new_message', (message) => {
  // Handle new message
});

socket.emit('join_squad', communityId);
socket.emit('send_message', { communityId, content: 'Hello!' });
```

---

## Verification Checklist

Before frontend phase:

- [ ] `/api/health` returns healthy status
- [ ] User can register via Firebase + sync
- [ ] User can complete profile
- [ ] User can create general squad
- [ ] User can create game squad with Riot ID
- [ ] User can invite member
- [ ] Invited user receives notification
- [ ] Invited user can accept
- [ ] Squad chat works in real-time
- [ ] Bot commands respond correctly
- [ ] Stats refresh works with cooldown
- [ ] Dashboard shows all members
- [ ] Preferences hide stats when disabled
- [ ] Rate limiting blocks abuse
- [ ] Non-members cannot access squad data
