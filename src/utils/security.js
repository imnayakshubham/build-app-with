const SENSITIVE_PATTERNS = [
    {
        pattern: /(password|pwd|secret|key|token|auth)[=:]\s*['"]?([^'"\s,}]+)/gi,
        replacement: '$1=***REDACTED***'
    },
    {
        pattern: /(mongodb|postgresql|mysql):\/\/[^:]+:([^@]+)@/gi,
        replacement: '$1://***:***REDACTED***@'
    },
    {
        pattern: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
        replacement: 'Bearer ***REDACTED***'
    }
];

export function sanitizeSensitiveData(input) {
    if (typeof input !== 'string') return input;

    return SENSITIVE_PATTERNS.reduce(
        (text, { pattern, replacement }) => text.replace(pattern, replacement),
        input
    );
}
