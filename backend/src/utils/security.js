const MONGO_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const SAFE_STRING_REGEX = /^[\w\s\-.,!?@#$%&*()+=:;'"<>[\]{}|\\\/~`]+$/;

export function sanitizeString(input, maxLength = 1000) {
    if (typeof input !== 'string') return '';

    let sanitized = input
        .replace(/[\x00-\x1F\x7F]/g, '')
        .trim();

    if (sanitized.length > maxLength) {
        sanitized = sanitized.substring(0, maxLength);
    }

    return sanitized;
}

export function sanitizeMessage(input) {
    if (typeof input !== 'string') return '';

    return sanitizeString(input, 2000)
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+=/gi, '');
}

export function isValidMongoId(id) {
    if (typeof id !== 'string') return false;
    return MONGO_ID_REGEX.test(id);
}

export function isValidUsername(username) {
    if (typeof username !== 'string') return false;
    return USERNAME_REGEX.test(username);
}

export function sanitizeUsername(input) {
    if (typeof input !== 'string') return '';
    return input.replace(/[^a-zA-Z0-9_]/g, '').substring(0, 20);
}

export function sanitizeForLog(data) {
    if (!data || typeof data !== 'object') return data;

    const sensitiveKeys = [
        'password', 'token', 'apiKey', 'api_key', 'secret',
        'authorization', 'cookie', 'session', 'puuid', 'PUUID'
    ];

    const sanitized = { ...data };

    for (const key of Object.keys(sanitized)) {
        const lowerKey = key.toLowerCase();
        if (sensitiveKeys.some(sk => lowerKey.includes(sk.toLowerCase()))) {
            sanitized[key] = '[REDACTED]';
        }
    }

    return sanitized;
}

export function createSafeError(userMessage, statusCode = 500) {
    return {
        error: userMessage,
        statusCode
    };
}

export function safeErrorResponse(res, error, defaultMessage = 'An error occurred') {
    const statusCode = error.statusCode || 500;
    const message = statusCode >= 500 ? defaultMessage : (error.message || defaultMessage);

    res.status(statusCode).json({ error: message });
}

export function validateSquadAccess(membership, requiredRole = null) {
    if (!membership) {
        return { valid: false, error: 'Not a squad member', statusCode: 403 };
    }

    if (requiredRole) {
        const roleHierarchy = { player: 1, captain: 2, leader: 3 };
        const userLevel = roleHierarchy[membership.role] || 0;
        const requiredLevel = roleHierarchy[requiredRole] || 0;

        if (userLevel < requiredLevel) {
            return { valid: false, error: 'Insufficient permissions', statusCode: 403 };
        }
    }

    return { valid: true };
}

export function redactStatsForPrivacy(member, showStats) {
    if (showStats) return member;

    return {
        ...member,
        stats: { hidden: true },
        rawStats: null,
        rankValue: 0,
        statsHidden: true
    };
}
