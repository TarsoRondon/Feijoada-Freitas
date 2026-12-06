import fs from 'fs/promises';
import path from 'path';
import { createHash } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { serialize, parse } from 'cookie';

const isProduction = process.env.NODE_ENV === 'production';
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const hasSupabase = Boolean(SUPABASE_URL && SERVICE_KEY && !SUPABASE_URL.includes('SEU-PROJETO'));

export class ConfigError extends Error {}
export function missingVars() {
  const out = [];
  if (!SUPABASE_URL || SUPABASE_URL.includes('SEU-PROJETO')) out.push('SUPABASE_URL');
  if (!SERVICE_KEY) out.push('SUPABASE_SERVICE_ROLE_KEY');
  return out;
}

let supabase;
export function getDb() {
  if (!hasSupabase) return null;
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabase;
}

// Lida só quando necessária, para o build não falhar antes de as variáveis serem cadastradas.
// Sem SESSION_SECRET, deriva a chave de assinatura da chave service_role (que só o servidor conhece).
function getSecret() {
  let value = process.env.SESSION_SECRET || '';
  if (!value && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    value = createHash('sha256').update('feijoada-freitas-session:' + process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex');
  }
  if (!value && !isProduction) value = 'desenvolvimento-local-chave-temporaria-nao-usar-em-producao';
  if (isProduction && value.length < 32) {
    throw new ConfigError('Faltam variáveis na Vercel: SUPABASE_SERVICE_ROLE_KEY (ou SESSION_SECRET).');
  }
  return new TextEncoder().encode(value);
}

const dataDir = path.join(process.cwd(), 'data');
const dataFile = path.join(dataDir, 'local-db.json');

/* ---------- Sessão ---------- */
export function cookieOptions(value, maxAge = 60 * 60 * 24 * 7) {
  return serialize('freitas_session', value, {
    httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/', maxAge,
  });
}
export async function createSession(username, mustChangePassword) {
  return new SignJWT({ username, mustChangePassword })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}
export async function getSession(req) {
  try {
    const token = parse(req.headers.cookie || '').freitas_session;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch { return null; }
}
export async function requireAuth(req, res) {
  const session = await getSession(req);
  if (!session) { res.status(401).json({ error: 'Sua sessão expirou. Entre novamente.' }); return null; }
  if (session.mustChangePassword) {
    res.status(403).json({ error: 'Troque a senha inicial antes de acessar o sistema.', mustChangePassword: true });
    return null;
  }
  return session;
}

/* ---------- Armazenamento local (somente desenvolvimento) ---------- */
async function writeLocal(data) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2), { mode: 0o600 });
}
async function readLocal() {
  await fs.mkdir(dataDir, { recursive: true });
  try { return JSON.parse(await fs.readFile(dataFile, 'utf8')); }
  catch { const empty = { admin: null, orders: [] }; await writeLocal(empty); return empty; }
}

/* ---------- Administrador ---------- */
export async function getAdmin() {
  const db = getDb();
  if (db) {
    const { data, error } = await db.from('admin_credentials').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    if (data) return data;
    const username = process.env.ADMIN_USERNAME || 'admin';
    const initial = process.env.ADMIN_INITIAL_PASSWORD;
    if (typeof initial !== 'string' || initial.length < 1 || initial.length > 4) {
      throw new Error('Configure ADMIN_INITIAL_PASSWORD com 1 a 4 caracteres.');
    }
    const password_hash = await bcrypt.hash(initial, 12);
    const result = await db.from('admin_credentials')
      .insert({ id: 1, username, password_hash, must_change_password: true }).select('*').single();
    if (result.error) throw result.error;
    return result.data;
  }
  if (isProduction) throw new ConfigError('Faltam variáveis na Vercel: ' + (missingVars().join(', ') || 'SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY') + '. Cadastre e faça Redeploy.');
  const local = await readLocal();
  if (!local.admin) {
    const username = process.env.ADMIN_USERNAME || 'admin';
    const initial = process.env.ADMIN_INITIAL_PASSWORD || '1234';
    if (initial.length < 1 || initial.length > 4) throw new Error('A senha inicial deve ter de 1 a 4 caracteres.');
    local.admin = { id: 1, username, password_hash: await bcrypt.hash(initial, 12), must_change_password: true };
    await writeLocal(local);
  }
  return local.admin;
}
export async function updateAdminPassword(hash) {
  const db = getDb();
  if (db) {
    const { error } = await db.from('admin_credentials')
      .update({ password_hash: hash, must_change_password: false, updated_at: new Date().toISOString() }).eq('id', 1);
    if (error) throw error;
    return;
  }
  const local = await readLocal();
  if (!local.admin) throw new Error('Administrador não inicializado.');
  local.admin.password_hash = hash; local.admin.must_change_password = false;
  await writeLocal(local);
}

/* ---------- Limite de tentativas de login ---------- */
const MAX_FAILURES = 5;
const WINDOW_MIN = 15;
const memoryFailures = new Map();

export function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (fwd || req.socket?.remoteAddress || 'desconhecido').slice(0, 64);
}
export async function isLockedOut(ip) {
  const since = new Date(Date.now() - WINDOW_MIN * 60 * 1000);
  const db = getDb();
  if (db) {
    const { count, error } = await db.from('login_attempts')
      .select('id', { count: 'exact', head: true }).eq('ip', ip).gte('created_at', since.toISOString());
    if (error) throw error;
    return (count || 0) >= MAX_FAILURES;
  }
  const list = (memoryFailures.get(ip) || []).filter(t => t > since.getTime());
  memoryFailures.set(ip, list);
  return list.length >= MAX_FAILURES;
}
export async function recordFailure(ip) {
  const db = getDb();
  if (db) {
    await db.from('login_attempts').insert({ ip });
    // limpeza oportunista de registros antigos
    await db.from('login_attempts').delete().lt('created_at', new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    return;
  }
  memoryFailures.set(ip, [...(memoryFailures.get(ip) || []), Date.now()]);
}
export async function clearFailures(ip) {
  const db = getDb();
  if (db) { await db.from('login_attempts').delete().eq('ip', ip); return; }
  memoryFailures.delete(ip);
}
export const LOCKOUT_MESSAGE = `Muitas tentativas incorretas. Aguarde ${WINDOW_MIN} minutos e tente de novo.`;

/* ---------- Pedidos: conversão entre o formato do app e as colunas do banco ---------- */
const nul = v => (v === '' || v === undefined || v === null ? null : v);
export function toRow(o) {
  return {
    customer_name: String(o.name).trim(),
    phone: nul(o.phone),
    description: nul(o.description),
    quantity: Number(o.qty),
    unit_price: Number(o.unitPrice) || 0,
    total: o.value === '' || o.value == null ? null : Number(o.value),
    modality: o.type,
    conference_status: o.status,
    payment_status: o.payment,
    payment_method: nul(o.paymentMethod),
    order_date: nul(o.orderDate),
    due_date: nul(o.deliveryDate),
    orientation: nul(o.orientation),
    notes: nul(o.notes),
    delivered: Boolean(o.delivered),
    delivered_at: o.delivered ? (o.deliveredAt || new Date().toISOString()) : null,
  };
}
export function fromRow(r) {
  return {
    id: Number(r.id),
    name: r.customer_name,
    phone: r.phone || '',
    description: r.description || '',
    qty: r.quantity,
    unitPrice: Number(r.unit_price),
    value: r.total === null ? null : Number(r.total),
    type: r.modality,
    status: r.conference_status,
    payment: r.payment_status,
    paymentMethod: r.payment_method || '',
    orderDate: r.order_date || '',
    deliveryDate: r.due_date || '',
    orientation: r.orientation || '',
    notes: r.notes || '',
    delivered: Boolean(r.delivered),
    deliveredAt: r.delivered_at || null,
    updatedAt: r.updated_at,
  };
}

export async function listOrders() {
  const db = getDb();
  if (db) {
    const { data, error } = await db.from('orders').select('*').order('id', { ascending: true });
    if (error) throw error;
    return (data || []).map(fromRow);
  }
  return (await readLocal()).orders;
}
export async function createOrder(order) {
  const db = getDb();
  if (db) {
    const { data, error } = await db.from('orders').insert(toRow(order)).select('*').single();
    if (error) throw error;
    return fromRow(data);
  }
  const local = await readLocal();
  const saved = { ...order, id: Date.now(), updatedAt: new Date().toISOString() };
  local.orders.push(saved); await writeLocal(local);
  return saved;
}
export async function updateOrder(id, order) {
  const db = getDb();
  if (db) {
    const { data, error } = await db.from('orders').update(toRow(order)).eq('id', id).select('*').maybeSingle();
    if (error) throw error;
    return data ? fromRow(data) : null;
  }
  const local = await readLocal();
  const index = local.orders.findIndex(item => Number(item.id) === id);
  if (index < 0) return null;
  local.orders[index] = { ...order, id, updatedAt: new Date().toISOString() };
  await writeLocal(local);
  return local.orders[index];
}
export async function removeOrder(id) {
  const db = getDb();
  if (db) {
    const { error } = await db.from('orders').delete().eq('id', Number(id));
    if (error) throw error;
    return;
  }
  const local = await readLocal();
  local.orders = local.orders.filter(item => Number(item.id) !== Number(id));
  await writeLocal(local);
}
