const LOG_LEVELS = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3
};

const currentLevel = process.env.LOG_LEVEL || 'info';

function shouldLog(level) {
    return LOG_LEVELS[level] <= LOG_LEVELS[currentLevel];
}

function formatMessage(level, category, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const requestId = meta.requestId || '-';
    const userId = meta.userId || '-';

    const sanitizedMeta = { ...meta };
    delete sanitizedMeta.requestId;
    delete sanitizedMeta.userId;
    delete sanitizedMeta.password;
    delete sanitizedMeta.token;
    delete sanitizedMeta.apiKey;

    const metaStr = Object.keys(sanitizedMeta).length > 0
        ? ` ${JSON.stringify(sanitizedMeta)}`
        : '';

    return `[${timestamp}] [${level.toUpperCase()}] [${requestId}] [${userId}] [${category}] ${message}${metaStr}`;
}

export const logger = {
    error(category, message, meta = {}) {
        if (shouldLog('error')) {
            console.error(formatMessage('error', category, message, meta));
        }
    },

    warn(category, message, meta = {}) {
        if (shouldLog('warn')) {
            console.warn(formatMessage('warn', category, message, meta));
        }
    },

    info(category, message, meta = {}) {
        if (shouldLog('info')) {
            console.log(formatMessage('info', category, message, meta));
        }
    },

    debug(category, message, meta = {}) {
        if (shouldLog('debug')) {
            console.log(formatMessage('debug', category, message, meta));
        }
    }
};

export function requestLogger(req, res, next) {
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    req.requestId = requestId;

    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        const userId = req.user?.uid || '-';

        logger.info('HTTP', `${req.method} ${req.path} ${res.statusCode}`, {
            requestId,
            userId,
            duration: `${duration}ms`,
            ip: req.ip
        });
    });

    next();
}

export function errorHandler(err, req, res, next) {
    const requestId = req.requestId || '-';
    const userId = req.user?.uid || '-';

    const errorType = err.name || 'UnknownError';
    const statusCode = err.statusCode || 500;

    logger.error('UNHANDLED', err.message, {
        requestId,
        userId,
        errorType,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });

    if (!res.headersSent) {
        res.status(statusCode).json({
            error: statusCode === 500 ? 'Internal server error' : err.message,
            requestId
        });
    }
}
