import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseCommand } from '../../src/services/botEngine.js';

describe('Bot Engine', () => {
    describe('parseCommand', () => {
        it('should parse /stats command with mention', () => {
            const result = parseCommand('/stats @player1');
            expect(result).toEqual({
                command: '/stats',
                args: ['@player1']
            });
        });

        it('should parse /top command', () => {
            const result = parseCommand('/top');
            expect(result).toEqual({
                command: '/top',
                args: []
            });
        });

        it('should parse /rankings command', () => {
            const result = parseCommand('/rankings');
            expect(result).toEqual({
                command: '/rankings',
                args: []
            });
        });

        it('should return null for non-command messages', () => {
            expect(parseCommand('hello world')).toBeNull();
            expect(parseCommand('just text')).toBeNull();
        });

        it('should return null for unknown commands', () => {
            expect(parseCommand('/unknown')).toBeNull();
            expect(parseCommand('/fake command')).toBeNull();
        });

        it('should return null for empty input', () => {
            expect(parseCommand('')).toBeNull();
            expect(parseCommand(null)).toBeNull();
            expect(parseCommand(undefined)).toBeNull();
        });

        it('should be case insensitive', () => {
            expect(parseCommand('/STATS @player')).toEqual({
                command: '/stats',
                args: ['@player']
            });
        });

        it('should handle multiple arguments', () => {
            const result = parseCommand('/stats @player1 extra args');
            expect(result.args).toHaveLength(3);
        });
    });
});
