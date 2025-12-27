import { describe, it, expect } from 'vitest';
import {
    sanitizeString,
    sanitizeMessage,
    isValidMongoId,
    isValidUsername,
    sanitizeUsername,
    sanitizeForLog,
    validateSquadAccess
} from '../../src/utils/security.js';

describe('Security Utilities', () => {
    describe('sanitizeString', () => {
        it('should trim whitespace', () => {
            expect(sanitizeString('  hello  ')).toBe('hello');
        });

        it('should remove control characters', () => {
            expect(sanitizeString('hello\x00world')).toBe('helloworld');
        });

        it('should enforce max length', () => {
            const long = 'a'.repeat(1500);
            expect(sanitizeString(long, 100)).toHaveLength(100);
        });

        it('should return empty for non-string', () => {
            expect(sanitizeString(null)).toBe('');
            expect(sanitizeString(123)).toBe('');
        });
    });

    describe('sanitizeMessage', () => {
        it('should remove script tags', () => {
            const input = 'Hello <script>alert("xss")</script> World';
            expect(sanitizeMessage(input)).not.toContain('<script>');
        });

        it('should remove javascript: protocol', () => {
            const input = 'Click javascript:alert(1)';
            expect(sanitizeMessage(input)).not.toContain('javascript:');
        });

        it('should remove event handlers', () => {
            const input = 'Click onclick=alert(1)';
            expect(sanitizeMessage(input)).not.toContain('onclick=');
        });

        it('should preserve normal text', () => {
            expect(sanitizeMessage('Hello World!')).toBe('Hello World!');
        });
    });

    describe('isValidMongoId', () => {
        it('should return true for valid 24-char hex', () => {
            expect(isValidMongoId('507f1f77bcf86cd799439011')).toBe(true);
        });

        it('should return false for invalid IDs', () => {
            expect(isValidMongoId('invalid')).toBe(false);
            expect(isValidMongoId('507f1f77bcf86cd79943901')).toBe(false);
            expect(isValidMongoId('')).toBe(false);
            expect(isValidMongoId(null)).toBe(false);
        });
    });

    describe('isValidUsername', () => {
        it('should accept valid usernames', () => {
            expect(isValidUsername('Player123')).toBe(true);
            expect(isValidUsername('test_user')).toBe(true);
        });

        it('should reject invalid usernames', () => {
            expect(isValidUsername('ab')).toBe(false);
            expect(isValidUsername('user@name')).toBe(false);
            expect(isValidUsername('a'.repeat(25))).toBe(false);
        });
    });

    describe('sanitizeForLog', () => {
        it('should redact sensitive fields', () => {
            const data = {
                username: 'test',
                password: 'secret123',
                token: 'abc123',
                apiKey: 'key123'
            };
            const result = sanitizeForLog(data);
            expect(result.username).toBe('test');
            expect(result.password).toBe('[REDACTED]');
            expect(result.token).toBe('[REDACTED]');
            expect(result.apiKey).toBe('[REDACTED]');
        });

        it('should handle null/undefined', () => {
            expect(sanitizeForLog(null)).toBe(null);
            expect(sanitizeForLog(undefined)).toBe(undefined);
        });
    });

    describe('validateSquadAccess', () => {
        it('should reject null membership', () => {
            const result = validateSquadAccess(null);
            expect(result.valid).toBe(false);
            expect(result.statusCode).toBe(403);
        });

        it('should accept any member without role requirement', () => {
            const result = validateSquadAccess({ role: 'player' });
            expect(result.valid).toBe(true);
        });

        it('should check role hierarchy', () => {
            expect(validateSquadAccess({ role: 'player' }, 'captain').valid).toBe(false);
            expect(validateSquadAccess({ role: 'captain' }, 'captain').valid).toBe(true);
            expect(validateSquadAccess({ role: 'leader' }, 'captain').valid).toBe(true);
        });
    });
});
