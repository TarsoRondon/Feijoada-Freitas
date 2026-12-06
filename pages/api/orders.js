import { requireAuth, listOrders, createOrder, updateOrder, removeOrder } from '../../lib/server';

const allowedTypes = ['Entrega', 'Retirada', 'Presente'];
const allowedStatus = ['A conferir', 'Verificado', 'Cancelado'];
const allowedPayment = ['Pago', 'Pendente'];
const allowedMethods = ['', 'Pix', 'Dinheiro'];
const isDate = v => v === '' || v == null || /^\d{4}-\d{2}-\d{2}$/.test(v);

function validate(input) {
  if (!input || typeof input.name !== 'string' || !input.name.trim()) return 'Informe o nome do cliente.';
  if (input.name.trim().length > 100) return 'O nome do cliente é longo demais.';
  if (!Number.isInteger(Number(input.qty)) || Number(input.qty) < 1) return 'A quantidade deve ser pelo menos 1.';
  if (!allowedTypes.includes(input.type)) return 'Selecione uma modalidade válida.';
  if (!allowedStatus.includes(input.status)) return 'Selecione uma situação de conferência válida.';
  if (!allowedPayment.includes(input.payment)) return 'Selecione uma situação de pagamento válida.';
  if (!allowedMethods.includes(input.paymentMethod ?? '')) return 'Selecione uma forma de pagamento válida.';
  if (input.value !== null && input.value !== '' && input.value !== undefined &&
      (!Number.isFinite(Number(input.value)) || Number(input.value) < 0)) return 'Informe um valor válido.';
  if (input.delivered !== undefined && typeof input.delivered !== 'boolean') return 'Situação de entrega inválida.';
  if (!isDate(input.orderDate) || !isDate(input.deliveryDate)) return 'Data inválida.';
  return null;
}

export default async function handler(req, res) {
  const session = await requireAuth(req, res);
  if (!session) return;
  try {
    if (req.method === 'GET') return res.json(await listOrders());

    if (req.method === 'POST') {
      const error = validate(req.body);
      if (error) return res.status(400).json({ error });
      return res.status(201).json(await createOrder(req.body));
    }
    if (req.method === 'PUT') {
      const error = validate(req.body);
      if (error) return res.status(400).json({ error });
      const id = Number(req.body.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'ID inválido.' });
      const saved = await updateOrder(id, req.body);
      if (!saved) return res.status(404).json({ error: 'Pedido não encontrado.' });
      return res.json(saved);
    }
    if (req.method === 'DELETE') {
      const id = Number(req.query.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'ID inválido.' });
      await removeOrder(id);
      return res.json({ ok: true });
    }
    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Não foi possível acessar os pedidos. Confira o banco de dados.' });
  }
}
