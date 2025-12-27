import Membership from '../models/Membership.js';
import { isValidMongoId } from '../utils/security.js';
import { logger } from '../utils/logger.js';

const ROLE_HIERARCHY = {
    leader: 3,
    captain: 2,
    player: 1
};

export const checkMembership = async (req, res, next) => {
    const communityId = req.params.id || req.params.communityId;
    const userId = req.user?.uid;

    if (!userId) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    if (!communityId || !isValidMongoId(communityId)) {
        return res.status(400).json({ error: 'Invalid squad ID' });
    }

    try {
        const membership = await Membership.findOne({ userId, communityId });

        if (!membership) {
            logger.warn('PERMISSION', 'Non-member access attempt', {
                userId,
                communityId
            });
            return res.status(403).json({ error: 'Not a member of this squad' });
        }

        req.membership = membership;
        req.communityId = communityId;
        next();
    } catch (error) {
        logger.error('PERMISSION', 'Membership check failed', { userId, communityId });
        return res.status(500).json({ error: 'Failed to verify access' });
    }
};

export const requireRole = (minRole) => {
    return (req, res, next) => {
        if (!req.membership) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const userRoleLevel = ROLE_HIERARCHY[req.membership.role] || 0;
        const requiredLevel = ROLE_HIERARCHY[minRole] || 0;

        if (userRoleLevel < requiredLevel) {
            logger.warn('PERMISSION', 'Insufficient role', {
                userId: req.user?.uid,
                userRole: req.membership.role,
                requiredRole: minRole
            });
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        next();
    };
};

export const requireOwner = (req, res, next) => {
    if (!req.membership) {
        return res.status(403).json({ error: 'Access denied' });
    }

    if (req.membership.role !== 'leader') {
        logger.warn('PERMISSION', 'Non-leader action attempt', {
            userId: req.user?.uid,
            role: req.membership.role
        });
        return res.status(403).json({ error: 'Only the leader can perform this action' });
    }
    next();
};

export const preventSelfEscalation = (req, res, next) => {
    const targetUserId = req.params.userId || req.body.userId;
    const actorUserId = req.user?.uid;

    if (targetUserId === actorUserId) {
        const newRole = req.body.role;
        const currentRole = req.membership?.role;

        if (newRole && ROLE_HIERARCHY[newRole] > ROLE_HIERARCHY[currentRole]) {
            logger.warn('PERMISSION', 'Self-escalation attempt blocked', {
                userId: actorUserId,
                fromRole: currentRole,
                toRole: newRole
            });
            return res.status(403).json({ error: 'Cannot escalate own permissions' });
        }
    }

    next();
};
