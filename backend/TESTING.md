# GameChanger Testing Strategy

## Overview

This document defines the testing approach for validating all critical user flows, ensuring permission boundaries, and protecting against regressions.

### Test Pyramid
1. **Unit Tests** - Core utilities, parsers, validators
2. **Integration Tests** - API endpoints, database operations
3. **Manual Tests** - End-to-end flows, UI verification

---

## Manual Test Checklists

### AUTH-001: User Registration
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /register | Registration form displays |
| 2 | Enter valid email + password | Form accepts input |
| 3 | Submit form | Redirect to profile setup |
| 4 | Try duplicate email | Error: "Email already in use" |
| 5 | Try weak password | Error: "Password too weak" |

### AUTH-002: User Login
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open /login | Login form displays |
| 2 | Enter valid credentials | Redirect to home |
| 3 | Enter wrong password | Error: "Invalid credentials" |
| 4 | Session persists on refresh | User stays logged in |

### AUTH-003: Logout
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click logout | Redirect to login |
| 2 | Try accessing protected route | Redirect to login |

---

### SQUAD-001: Create Game-Specific Squad
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Navigate to create squad | Form displays |
| 2 | Select "Game Squad" + LoL | Game identity form appears |
| 3 | Enter valid Riot ID | Account verified |
| 4 | Submit | Squad created, user is leader |
| 5 | Try invalid Riot ID | Error: "Account not found" |

### SQUAD-002: Create General Squad
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Select "General Squad" | No game identity required |
| 2 | Submit | Squad created, no stats features |

### SQUAD-003: Invite Member
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Search for user | Results appear |
| 2 | Send invite (as leader/captain) | Notification sent |
| 3 | Try invite as player | Error: "Insufficient permissions" |

### SQUAD-004: Accept Invite
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | View notifications | Invite visible |
| 2 | Accept invite | Added to squad |
| 3 | Try accept expired invite | Error: "Invite expired" |

### SQUAD-005: Leave Squad
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click leave (as member) | Removed from squad |
| 2 | Leave as only leader | Leadership transfers or squad disbands |

### SQUAD-006: Role Management
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Promote player to captain (as leader) | Role updated |
| 2 | Try promote self | Error: "Cannot escalate own permissions" |
| 3 | Try demote leader (as captain) | Error: "Insufficient permissions" |

---

### RIOT-001: Link Game Identity
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Enter Riot ID (Name#Tag) | PUUID fetched |
| 2 | Select region | Account verified |
| 3 | Link account | Stats appear on dashboard |
| 4 | Try duplicate PUUID | Error: "Already linked" |

### RIOT-002: View Dashboard Stats
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Open squad with linked identity | Dashboard loads |
| 2 | Stats display correctly | Rank, W/L, etc visible |
| 3 | Hidden stats (privacy off) | Shows "Stats hidden" |

### RIOT-003: Refresh Stats
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click refresh | New stats fetched |
| 2 | Click again within 5min | Error: "Cooldown active" |
| 3 | General squad refresh | Error: "Only for game squads" |

### RIOT-004: Insights
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | View insights panel | Rankings calculated |
| 2 | Hidden members excluded | Only visible stats in rankings |

---

### CHAT-001: Send Message
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Type message | Appears in chat |
| 2 | Other members see it | Real-time delivery |
| 3 | Try empty message | Error: "Cannot be empty" |
| 4 | Try message >2000 chars | Error: "Too long" |

### CHAT-002: Bot Commands
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Send `/stats @player` | Bot shows player stats |
| 2 | Send `/top` | Bot shows top performers |
| 3 | Send `/rankings` | Bot shows leaderboard |
| 4 | Bot in general squad | Error: "Only game squads" |
| 5 | Query hidden stats | Shows "Stats hidden" |

### CHAT-003: Message Rate Limit
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Send 30 msgs in 1 min | All succeed |
| 2 | Send 31st msg | Error: "Slow down" |

---

### NOTIF-001: Invite Notifications
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Receive invite | Notification appears |
| 2 | Accept invite | Notification marked read |

### NOTIF-002: Squad Event Notifications
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Member links identity | Notification sent |
| 2 | Rank change detected | Notification sent |
| 3 | Preference off | No notification |

### NOTIF-003: Mark All Read
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Click mark all read | All notifications marked |

---

### PREF-001: Stats Visibility
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Toggle off "Show stats" | Other members see "Hidden" |
| 2 | Toggle on | Stats visible again |

### PREF-002: Notification Preferences
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Toggle off stat notifications | No rank change notifs |
| 2 | Toggle off activity notifications | No member join notifs |

---

### SECURITY-001: Rate Limiting
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Make 100 API calls/min | All succeed |
| 2 | Make 101st call | 429 response |
| 3 | Check rate limit headers | Headers present |

### SECURITY-002: Permission Boundary
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Non-member access squad API | 403 Forbidden |
| 2 | Player tries leader action | 403 Forbidden |
| 3 | Try access other user data | 403 Forbidden |

### SECURITY-003: Input Sanitization
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | Send XSS in message | Script tags stripped |
| 2 | Invalid MongoDB ID | 400 Bad Request |

### SECURITY-004: Connection Flood
| Step | Action | Expected Result |
|------|--------|-----------------|
| 1 | 20 socket connections/min | All succeed |
| 2 | 21st connection | Rejected |

---

## Quality Gates

### PRE-RELEASE CHECKLIST

#### Must Pass (Blocking)
- [ ] All unit tests pass
- [ ] AUTH-001, AUTH-002 pass
- [ ] SQUAD-001, SQUAD-003, SQUAD-004 pass
- [ ] RIOT-001, RIOT-002 pass
- [ ] CHAT-001, CHAT-002 pass
- [ ] SECURITY-001, SECURITY-002 pass

#### Should Pass (Warning)
- [ ] All NOTIF tests pass
- [ ] All PREF tests pass
- [ ] RIOT-003, RIOT-004 pass

#### Performance Baselines
- [ ] API response <500ms (p95)
- [ ] Socket message delivery <100ms
- [ ] Dashboard load <2s

### DEPLOYMENT GATES

| Gate | Criteria | Action on Fail |
|------|----------|----------------|
| Unit Tests | 100% pass | Block deploy |
| Critical Flows | AUTH, SQUAD, RIOT core | Block deploy |
| Security Tests | All SECURITY-* pass | Block deploy |
| Non-Critical | NOTIF, PREF | Warn only |

---

## Mocking Strategy

### Riot API
- Use `tests/mocks/riotApi.mock.js`
- Mock responses for: account lookup, summoner data, ranked stats
- Test error scenarios: 404, 429, 503

### Redis
- Use in-memory mock in `tests/setup.js`
- Test cache hit/miss scenarios
- Test graceful degradation on Redis failure

### Firebase Auth
- Mock `verifyIdToken` to return test user
- Test auth failure scenarios separately

---

## Running Tests

```bash
# Run all tests
npm test

# Run with watch mode
npm run test:watch

# Run specific test file
npm test -- tests/unit/security.test.js
```
