import { verify } from './verify.mjs';

const url = process.env.NEON_DEV_DATABASE_URL?.trim();
if (!url) throw new Error('NEON_DEV_DATABASE_URL is required. No local fallback for Neon verification.');
await verify(url);
