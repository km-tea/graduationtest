import { json } from './_db.mjs';

export default async () => json({ ok: true });
export const config = { path: '/api/health' };
