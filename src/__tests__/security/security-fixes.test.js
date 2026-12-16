import { execa } from 'execa';
import { secureExec } from '#src/utils/secure-exec.js';
import { validateProjectName, safePathJoin } from '#src/utils/path-security.js';
import { sanitizeSensitiveData } from '#src/utils/security.js';

describe('Security Fixes', () => {
    describe('Project Name Validation', () => {
        it('should reject dangerous project names', () => {
            expect(() => validateProjectName('../../escape')).toThrow();
            expect(() => validateProjectName('/absolute/path')).toThrow();
            expect(() => validateProjectName('CON')).toThrow();
            expect(() => validateProjectName('project<script>')).toThrow();
            expect(() => validateProjectName('.hidden')).toThrow();
            expect(() => validateProjectName('')).toThrow();
            expect(() => validateProjectName('a'.repeat(51))).toThrow();
        });

        it('should accept valid project names', () => {
            expect(() => validateProjectName('my-app')).not.toThrow();
            expect(() => validateProjectName('my_app_123')).not.toThrow();
            expect(() => validateProjectName('a')).not.toThrow();
            expect(() => validateProjectName('a'.repeat(50))).not.toThrow();
        });
    });

    describe('Path Security', () => {
        it('should prevent directory traversal in path joins', () => {
            expect(() => safePathJoin('/base', '../../../etc/passwd')).toThrow();
            expect(() => safePathJoin('/base', 'sub/../../../etc')).toThrow();
            expect(() => safePathJoin('/base', '/absolute/path')).toThrow();
        });

        it('should allow safe path joins', () => {
            const result = safePathJoin('/base', 'subdir', 'file.txt');
            expect(result).toMatch(/^\/base/);
        });
    });

    describe('Sensitive Data Sanitization', () => {
        it('should redact passwords in strings', () => {
            const input = 'password=secret123 and secret=topsecret';
            const result = sanitizeSensitiveData(input);

            expect(result).not.toContain('secret123');
            expect(result).not.toContain('topsecret');
            expect(result).toContain('***REDACTED***');
        });

        it('should redact database URLs', () => {
            const input = 'mongodb://user:password@localhost/db';
            const result = sanitizeSensitiveData(input);

            expect(result).not.toContain('password');
            expect(result).toContain('***REDACTED***');
        });

        it('should redact Bearer tokens', () => {
            const input = 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
            const result = sanitizeSensitiveData(input);

            expect(result).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
            expect(result).toContain('***REDACTED***');
        });

        it('should preserve non-sensitive data', () => {
            const input = 'Installing package react@18.2.0';
            const result = sanitizeSensitiveData(input);

            expect(result).toBe(input);
        });
    });

    describe('Secure Command Execution', () => {
        it.each([
            ['rm', ['-rf', '/']],
            ['curl', ['http://evil.com']],
            ['npm', ['install', 'package; rm -rf /']],
            ['npm', ['publish']],
            ['npx', ['-y', 'malicious-package']]
        ])('refuses to run %s %j', async (command, args) => {
            execa.mockClear();
            await expect(secureExec(command, args)).rejects.toThrow('not in the allowlist');
            expect(execa).not.toHaveBeenCalled();
        });

        it('runs allowed commands without any way to prompt', async () => {
            execa.mockResolvedValue({ stdout: '' });
            await secureExec('npm', ['install'], { cwd: '/project' });
            expect(execa).toHaveBeenCalledWith('npm', ['install'], expect.objectContaining({
                cwd: '/project',
                stdin: 'ignore',
                env: expect.objectContaining({ CI: 'true' })
            }));
        });

        it('includes the command output in the error', async () => {
            execa.mockRejectedValue(Object.assign(new Error('failed'), { stderr: 'network unreachable' }));
            await expect(secureExec('npm', ['install'])).rejects.toThrow('network unreachable');
        });
    });
});
