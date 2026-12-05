import { getSession, getAdmin } from '../../../lib/server';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const session = await getSession(req);
  if (!session) return res.status(401).json({ authenticated: false });
  try { const admin = await getAdmin(); return res.json({ authenticated: true, username: admin.username, mustChangePassword: admin.must_change_password }); }
  catch (error) { return res.status(500).json({ error: error.message || 'Erro ao consultar acesso.' }); }
}
