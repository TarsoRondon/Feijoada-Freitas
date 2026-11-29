import { createClient } from '@supabase/supabase-js';
import { jwtVerify, SignJWT } from 'jose';

export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
  return createClient(url, key, { auth: { persistSession: false } });
}
function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('SESSION_SECRET deve ter pelo menos 32 caracteres.');
  return new TextEncoder().encode(value);
}
export async function makeSession(admin) {
  return new SignJWT({ username: admin.username, mustChangePassword: admin.must_change_password })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(admin.id).setIssuedAt().setExpirationTime('7d').sign(secret());
}
export async function getSession(req) {
  const token = req.cookies?.feijoada_session;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret()); return payload; } catch { return null; }
}
export function setSession(res, token) {
  res.setHeader('Set-Cookie', `feijoada_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `feijoada_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
export async function requireAdmin(req, res) {
  const session = await getSession(req);
  if (!session) { res.status(401).json({ error: 'Sua sessão expirou. Entre novamente.' }); return null; }
  if (session.mustChangePassword && !req.url?.includes('/auth/change-password')) {
    res.status(403).json({ error: 'Troque sua senha para continuar.', mustChangePassword: true }); return null;
  }
  return session;
}
export const message = (error) => error?.message || 'Ocorreu um erro inesperado.';
