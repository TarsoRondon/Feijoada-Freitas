import { clearSession } from '../../../lib/server';
export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  clearSession(res); return res.status(200).json({ message: 'Sessão encerrada.' });
}
