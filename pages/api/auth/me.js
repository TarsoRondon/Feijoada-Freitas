import { getSession } from '../../../lib/server';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Não autenticado.' });
  return res.status(200).json({ username: session.username, mustChangePassword: !!session.mustChangePassword });
}
