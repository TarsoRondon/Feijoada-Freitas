import bcrypt from 'bcryptjs';
import { getAdmin, getSession, cookieOptions, createSession, updateAdminPassword } from '../../../lib/server';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Faça login novamente.' });
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ error: 'A nova senha precisa ter pelo menos 8 caracteres.' });
  if (newPassword !== confirmPassword) return res.status(400).json({ error: 'A confirmação da nova senha não confere.' });
  try {
    const admin = await getAdmin();
    if (!await bcrypt.compare(currentPassword || '', admin.password_hash)) return res.status(400).json({ error: 'A senha atual está incorreta.' });
    await updateAdminPassword(await bcrypt.hash(newPassword, 12));
    res.setHeader('Set-Cookie', cookieOptions(await createSession(admin.username, false)));
    return res.json({ ok: true });
  } catch (error) { console.error(error); return res.status(500).json({ error: 'Não foi possível alterar a senha.' }); }
}
