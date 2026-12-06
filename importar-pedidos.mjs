// Importa dados-privados/pedidos-iniciais.json para o Supabase (uso opcional, local).
import 'dotenv/config';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local.'); process.exit(1); }
const file = new URL('./dados-privados/pedidos-iniciais.json', import.meta.url);
if (!fs.existsSync(file)) { console.error('Arquivo dados-privados/pedidos-iniciais.json não encontrado.'); process.exit(1); }

const nul = v => (v === '' || v == null ? null : v);
const orders = JSON.parse(fs.readFileSync(file, 'utf8'));
const rows = orders.map(o => ({
  id: Number(o.id), customer_name: o.name, phone: nul(o.phone), description: nul(o.description),
  quantity: Number(o.qty), unit_price: Number(o.unitPrice) || 0, total: o.value == null ? null : Number(o.value),
  modality: o.type, conference_status: o.status, payment_status: o.payment, payment_method: nul(o.paymentMethod),
  order_date: nul(o.orderDate), due_date: nul(o.deliveryDate), orientation: nul(o.orientation), notes: nul(o.notes),
}));
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { error } = await db.from('orders').upsert(rows, { onConflict: 'id' });
if (error) { console.error('Falha ao importar:', error.message); process.exit(1); }
console.log(`Importação concluída: ${rows.length} pedidos.`);
