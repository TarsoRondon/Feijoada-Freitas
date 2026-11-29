import bcrypt from 'bcryptjs';
import { db, getSession, makeSession, setSession, message } from '../../../lib/server';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const session = await getSession(req);
  if (!session) return res.status(401).json({ error: 'Entre novamente para trocar sua senha.' });
  const { currentPassword, newPassword, confirmPassword } = req.body || {};
  if (!currentPassword || !newPassword || !confirmPassword) return res.status(400).json({ error: 'Preencha todos os campos.' });
  if (String(newPassword).length < 8) return res.status(400).json({ error: 'A nova senha deve ter pelo menos 8 caracteres.' });
  if (newPassword !== confirmPassword) return res.status(400).json({ error: 'As novas senhas não coincidem.' });
  try {
    const client = db();
    const { data: admin, error } = await client.from('admin_users').select('*').eq('id', session.sub).single();
    if (error) throw error;
    if (!(await bcrypt.compare(String(currentPassword), admin.password_hash))) return res.status(400).json({ error: 'A senha atual está incorreta.' });
    const { error: updateError } = await client.from('admin_users').update({ password_hash: await bcrypt.hash(String(newPassword), 12), must_change_password: false }).eq('id', admin.id);
    if (updateError) throw updateError;
    const token = await makeSession({ ...admin, must_change_password: false }); setSession(res, token);
    return res.status(200).json({ message: 'Senha atualizada com sucesso.' });
  } catch (error) { return res.status(500).json({ error: message(error) }); }
}
