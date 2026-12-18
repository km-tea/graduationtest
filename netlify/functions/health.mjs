import { json } from './_db.mjs';
import { LIMIT_SEC } from './_config.mjs';

export default async () => json({ ok: true, limit: LIMIT_SEC });
export const config = { path: '/api/health' };
