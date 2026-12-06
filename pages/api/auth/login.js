import bcrypt from 'bcryptjs';
import {
  getAdmin, createSession, cookieOptions,
  clientIp, isLockedOut, recordFailure, clearFailures, LOCKOUT_MESSAGE, ConfigError,
} from '../../../lib/server';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  try {
    const ip = clientIp(req);
    if (await isLockedOut(ip)) return res.status(429).json({ error: LOCKOUT_MESSAGE });

    const { username, password } = req.body || {};
    const admin = await getAdmin();
    const ok = username === admin.username && typeof password === 'string' &&
      await bcrypt.compare(password, admin.password_hash);
    if (!ok) {
      await recordFailure(ip);
      return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
    }
    await clearFailures(ip);
    const token = await createSession(admin.username, admin.must_change_password);
    res.setHeader('Set-Cookie', cookieOptions(token));
    return res.json({ ok: true, mustChangePassword: admin.must_change_password });
  } catch (error) {
    console.error(error);
    if (error instanceof ConfigError) return res.status(500).json({ error: error.message });
    const code = error?.code || error?.status;
    return res.status(500).json({ error: 'Falha ao acessar o banco de dados' + (code ? ` (código ${code})` : '') + '. Confira as variáveis do Supabase na Vercel.' });
  }
}
