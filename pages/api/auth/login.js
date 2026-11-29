import bcrypt from 'bcryptjs';
import { db, makeSession, setSession, message } from '../../../lib/server';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Informe usuário e senha.' });
  try {
    const client = db();
    let { data: admin, error } = await client.from('admin_users').select('*').eq('username', String(username).trim()).maybeSingle();
    if (error) throw error;
    if (!admin) {
      const initialUser = process.env.ADMIN_USERNAME || 'admin';
      const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
      const count = await client.from('admin_users').select('id', { count: 'exact', head: true });
      if (count.error) throw count.error;
      if ((count.count || 0) === 0 && username === initialUser && initialPassword && password === initialPassword) {
        const created = await client.from('admin_users').insert({ username: initialUser, password_hash: await bcrypt.hash(initialPassword, 12), must_change_password: true }).select('*').single();
        if (created.error) throw created.error;
        admin = created.data;
      }
    }
    if (!admin || !(await bcrypt.compare(String(password), admin.password_hash))) return res.status(401).json({ error: 'Usuário ou senha incorretos.' });
    const token = await makeSession(admin); setSession(res, token);
    return res.status(200).json({ username: admin.username, mustChangePassword: admin.must_change_password });
  } catch (error) { return res.status(500).json({ error: message(error) }); }
}
