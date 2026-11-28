import { db, requireAdmin, message } from '../../lib/server';
const fields = ['customer_name','phone','quantity','unit_price','total','modality','payment_method','payment_status','conference_status','order_date','due_date','notes'];
function clean(body = {}) {
  const value = Object.fromEntries(fields.map(key => [key, body[key] ?? null]));
  value.customer_name = String(value.customer_name || '').trim();
  value.quantity = Number(value.quantity); value.unit_price = Number(value.unit_price); value.total = Number(value.total);
  if (!value.customer_name || !Number.isInteger(value.quantity) || value.quantity < 1 || !Number.isFinite(value.total) || value.total < 0 || !Number.isFinite(value.unit_price) || value.unit_price < 0) throw new Error('Confira o nome, a quantidade e os valores do pedido.');
  if (!['Entrega','Retirada','Presente'].includes(value.modality)) throw new Error('Selecione uma modalidade válida.');
  if (!['Pix','Dinheiro'].includes(value.payment_method)) throw new Error('Selecione uma forma de pagamento válida.');
  if (!['Pago','Pendente'].includes(value.payment_status) || !['A conferir','Verificado','Cancelado'].includes(value.conference_status)) throw new Error('Selecione situações válidas.');
  value.phone = value.phone || null; value.notes = value.notes || null; value.due_date = value.due_date || null;
  return value;
}
export default async function handler(req, res) {
  const admin = await requireAdmin(req, res); if (!admin) return;
  try {
    const client = db();
    if (req.method === 'GET') {
      const { data, error } = await client.from('orders').select('*').order('created_at', { ascending: false });
      if (error) throw error; return res.status(200).json(data || []);
    }
    if (req.method === 'POST') {
      let order; try { order = clean(req.body); } catch (e) { return res.status(400).json({ error: message(e) }); }
      const { data, error } = await client.from('orders').insert(order).select('*').single();
      if (error) throw error; return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const { id } = req.body || {}; if (!id) return res.status(400).json({ error: 'Pedido inválido.' });
      let order; try { order = clean(req.body); } catch (e) { return res.status(400).json({ error: message(e) }); }
      const { data, error } = await client.from('orders').update({ ...order, updated_at: new Date().toISOString() }).eq('id', id).select('*').single();
      if (error) throw error; return res.status(200).json(data);
    }
    if (req.method === 'DELETE') {
      const id = req.query.id; if (!id) return res.status(400).json({ error: 'Pedido inválido.' });
      const { error } = await client.from('orders').delete().eq('id', id); if (error) throw error; return res.status(204).end();
    }
    res.setHeader('Allow', 'GET, POST, PUT, DELETE'); return res.status(405).end();
  } catch (error) { return res.status(500).json({ error: message(error) }); }
}
