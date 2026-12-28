import 'dotenv/config';
import { rateLimit } from 'express-rate-limit';

// Validate JWT secret
const secret = process.env.JWT_SECRET;

if (!/^[a-f0-9]{64}$/i.test(secret ?? '')) {
    throw new Error(
        'JWT_SECRET must contain 64 hexadecimal characters'
    );
}

// JWT configuration
export const jwtSecret = Buffer.from(secret, 'hex');

export const jwtOptions = {
    algorithm: 'HS256',
    expiresIn: '15m'
};

// Login rate limiting
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
});