# GameChanger Deployment Guide

## Environment Model

| Aspect | Development | Production |
|--------|-------------|------------|
| NODE_ENV | `development` | `production` |
| Database | Separate cluster/db | Production cluster |
| Redis | Local or free tier | Managed Redis |
| Riot API | Dev key (rate limited) | Production key |
| CORS | `localhost:3000` | Your domain |
| Logging | `debug` level | `info` level |
| Stack traces | Shown in errors | Hidden |

---

## Required Environment Variables

### Backend

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | No | Default: 5000 |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `REDIS_URL` | No | Redis URL (defaults to localhost) |
| `FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `FIREBASE_CLIENT_EMAIL` | Yes | Firebase service account email |
| `FIREBASE_PRIVATE_KEY` | Yes | Firebase private key (with \n) |
| `RIOT_API_KEY` | Yes | Riot Games API key |
| `FRONTEND_URL` | Yes | Frontend URL for CORS |
| `LOG_LEVEL` | No | `error`, `warn`, `info`, `debug` |

### Frontend

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Backend API URL |
| `NEXT_PUBLIC_FIREBASE_*` | Yes | Firebase client config |

---

## Deployment Checklist

### Pre-Deployment

- [ ] All tests pass (`npm test`)
- [ ] No secrets in codebase (check `.gitignore`)
- [ ] Environment variables documented
- [ ] MongoDB Atlas production cluster ready
- [ ] Redis instance provisioned
- [ ] Riot API production key obtained (if needed)

### Backend Deployment (Render/Railway)

1. **Create new service**
   - Connect GitHub repository
   - Set root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`

2. **Set environment variables**
   ```
   NODE_ENV=production
   MONGODB_URI=mongodb+srv://...
   REDIS_URL=redis://...
   FIREBASE_PROJECT_ID=...
   FIREBASE_CLIENT_EMAIL=...
   FIREBASE_PRIVATE_KEY="-----BEGIN..."
   RIOT_API_KEY=RGAPI-...
   FRONTEND_URL=https://your-frontend.vercel.app
   LOG_LEVEL=info
   ```

3. **Verify deployment**
   - Check `/api/health` endpoint
   - Confirm MongoDB connection
   - Confirm Redis connection

### Frontend Deployment (Vercel/Netlify)

1. **Create new project**
   - Connect GitHub repository
   - Set root directory: `frontend`
   - Framework preset: Next.js

2. **Set environment variables**
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.onrender.com
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   ```

3. **Verify deployment**
   - Test login flow
   - Test squad creation
   - Test real-time chat

---

## Post-Deployment Verification

### Critical Checks

| Test | Expected | Blocking |
|------|----------|----------|
| `/api/health` returns 200 | Yes | Yes |
| MongoDB status: healthy | Yes | Yes |
| Redis status: healthy | Yes | No (degrades gracefully) |
| User can register | Yes | Yes |
| User can login | Yes | Yes |
| User can create squad | Yes | Yes |
| Chat messages delivered | Yes | Yes |

### Smoke Test Script

```bash
# Check health
curl https://your-backend.onrender.com/api/health

# Expected response:
# {"status":"healthy","dependencies":{"mongodb":{"status":"healthy"},...}}
```

---

## Security Checklist

- [ ] All secrets in environment variables (not code)
- [ ] HTTPS only in production
- [ ] CORS restricted to frontend domain
- [ ] Rate limiting active
- [ ] Security headers added
- [ ] Firebase rules configured
- [ ] MongoDB Atlas IP whitelist (if applicable)

---

## Troubleshooting

### Backend won't start
1. Check environment variable validation logs
2. Verify MongoDB connection string
3. Verify Firebase credentials format

### CORS errors
1. Check `FRONTEND_URL` matches exactly
2. Include protocol (`https://`)
3. No trailing slash

### Socket.io connection fails
1. Check CORS config includes socket
2. Verify WebSocket support on host
3. Check for proxy/load balancer issues

### Riot API errors
1. Check API key validity
2. Check rate limits (dev vs prod key)
3. Check circuit breaker state

---

## Rollback Procedure

1. Note current deployment version
2. Revert to previous deployment in hosting dashboard
3. Verify `/api/health` returns 200
4. Test critical flows
