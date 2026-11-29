import Head from 'next/head';
import { useCallback, useEffect, useMemo, useState } from 'react';

const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value || 0));
const today = () => new Date().toISOString().slice(0, 10);
const newOrderForm = () => ({ customer_name: '', phone: '', quantity: 1, unit_price: 0, total: 0, modality: 'Entrega', payment_method: 'Pix', payment_status: 'Pendente', conference_status: 'A conferir', order_date: today(), due_date: '', notes: '' });

async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'Não foi possível concluir a operação.');
  return data;
}

function Brand() { return <div className="brand"><span className="brandIcon">🍲</span><span>FEIJOADA<br /><b>DO FREITAS</b></span></div>; }
function Badge({ children }) { return <span className={`badge ${String(children).toLowerCase().replaceAll(' ', '-')}`}>{children}</span>; }
function Empty({ children = 'Nenhum pedido encontrado.' }) { return <div className="empty">▤<p>{children}</p></div>; }

export default function Home() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState('Visão geral');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [payFilter, setPayFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [modalityFilter, setModalityFilter] = useState('Todas');
  const [dateFilter, setDateFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(newOrderForm);
  const [login, setLogin] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const loadOrders = useCallback(async () => setOrders(await api('/api/orders')), []);
  useEffect(() => {
    api('/api/auth/me').then(async session => {
      setUser(session);
      if (!session.mustChangePassword) await loadOrders();
    }).catch(() => setUser(null)).finally(() => setLoading(false));
  }, [loadOrders]);

  const active = orders.filter(order => order.conference_status !== 'Cancelado');
  const sum = list => list.reduce((total, order) => total + Number(order.total || 0), 0);
  const paidOrders = active.filter(order => order.payment_status === 'Pago');
  const pendingOrders = active.filter(order => order.payment_status === 'Pendente');
  const totals = {
    units: active.reduce((total, order) => total + Number(order.quantity || 0), 0),
    revenue: sum(active), received: sum(paidOrders), pending: sum(pendingOrders)
  };
  const filteredOrders = useMemo(() => orders.filter(order =>
    (!query || order.customer_name.toLowerCase().includes(query.toLowerCase())) &&
    (payFilter === 'Todos' || order.payment_status === payFilter) &&
    (statusFilter === 'Todos' || order.conference_status === statusFilter) &&
    (modalityFilter === 'Todas' || order.modality === modalityFilter) &&
    (!dateFilter || order.due_date === dateFilter)
  ), [orders, query, payFilter, statusFilter, modalityFilter, dateFilter]);

  async function signIn(event) {
    event.preventDefault(); setError('');
    try {
      const session = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(login) });
      setUser(session);
      if (session.mustChangePassword) setPage('Trocar senha');
      else { await loadOrders(); setPage('Visão geral'); }
    } catch (err) { setError(err.message); }
  }
  async function changePassword(event) {
    event.preventDefault(); setError('');
    try {
      await api('/api/auth/change-password', { method: 'POST', body: JSON.stringify(passwords) });
      setUser({ ...user, mustChangePassword: false }); setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await loadOrders(); setPage('Visão geral'); setNotice('Senha atualizada com sucesso.');
    } catch (err) { setError(err.message); }
  }
  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null); setOrders([]); setPage('Visão geral');
  }
  function startNew() { setEditing(null); setForm(newOrderForm()); setError(''); setPage('Novo pedido'); }
  function startEdit(order) { setEditing(order.id); setForm({ ...newOrderForm(), ...order }); setError(''); setPage('Novo pedido'); }
  function updateForm(field, value) {
    setForm(previous => {
      const updated = { ...previous, [field]: value };
      if (field === 'quantity' || field === 'unit_price') updated.total = (Number(updated.quantity) || 0) * (Number(updated.unit_price) || 0);
      return updated;
    });
  }
  async function saveOrder(event) {
    event.preventDefault(); setError('');
    const order = { ...form, quantity: Number(form.quantity), unit_price: Number(form.unit_price), total: Number(form.total) };
    try {
      await api('/api/orders', { method: editing ? 'PUT' : 'POST', body: JSON.stringify(editing ? { ...order, id: editing } : order) });
      await loadOrders(); setPage('Pedidos'); setNotice(editing ? 'Pedido atualizado.' : 'Pedido cadastrado.');
    } catch (err) { setError(err.message); }
  }
  async function removeOrder(id) {
    if (!window.confirm('Deseja excluir este pedido?')) return;
    try { await api(`/api/orders?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); await loadOrders(); setNotice('Pedido excluído.'); }
    catch (err) { setError(err.message); }
  }

  if (loading) return <div className="loading">Carregando sistema…</div>;
  if (!user) return <><Head><title>Entrar | Feijoada do Freitas</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head><main className="login"><form className="loginCard" onSubmit={signIn}><Brand /><h1>Bem-vindo de volta</h1><p>Acesse o painel administrativo</p>{error && <div className="error">{error}</div>}<label>Usuário<input autoComplete="username" required value={login.username} onChange={event => setLogin({ ...login, username: event.target.value })} /></label><label>Senha<div className="password"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={login.password} onChange={event => setLogin({ ...login, password: event.target.value })} /><button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Ocultar' : 'Mostrar'}</button></div></label><button className="primary full">Entrar</button><small>Acesso restrito ao administrador autorizado.</small></form></main></>;

  if (user.mustChangePassword || page === 'Trocar senha') return <><Head><title>Trocar senha | Feijoada do Freitas</title><meta name="viewport" content="width=device-width, initial-scale=1" /></Head><main className="login"><form className="loginCard" onSubmit={changePassword}><Brand /><h1>Proteja sua conta</h1><p>Defina uma nova senha para continuar.</p>{error && <div className="error">{error}</div>}<label>Senha atual<input type="password" autoComplete="current-password" required value={passwords.currentPassword} onChange={event => setPasswords({ ...passwords, currentPassword: event.target.value })} /></label><label>Nova senha<input type="password" autoComplete="new-password" minLength="8" required value={passwords.newPassword} onChange={event => setPasswords({ ...passwords, newPassword: event.target.value })} /></label><label>Confirmar nova senha<input type="password" autoComplete="new-password" required value={passwords.confirmPassword} onChange={event => setPasswords({ ...passwords, confirmPassword: event.target.value })} /></label><button className="primary full">Salvar nova senha</button>{!user.mustChangePassword && <button type="button" className="textButton" onClick={() => setPage('Visão geral')}>Voltar ao painel</button>}</form></main></>;

  const byDate = {};
  active.forEach(order => { const date = order.order_date || 'Sem data'; byDate[date] = (byDate[date] || 0) + Number(order.total || 0); });
  const chartEntries = Object.entries(byDate).sort(([a], [b]) => a.localeCompare(b)).slice(-8);
  const maxRevenue = Math.max(1, ...chartEntries.map(([, value]) => value));
  const nav = [['Visão geral', '⌂'], ['Pedidos', '▤'], ['Novo pedido', '＋'], ['Entregas', '⇢'], ['Financeiro', '$']];
  const deliveries = active.filter(order => order.modality === 'Entrega');
  const pickups = active.filter(order => order.modality === 'Retirada');
  const gifts = active.filter(order => order.modality === 'Presente');
  const visibleForPeriod = active.filter(order => !dateFilter || order.order_date >= dateFilter);
  const paidForPeriod = visibleForPeriod.filter(order => order.payment_status === 'Pago');

  return <><Head><title>{page} | Feijoada do Freitas</title><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="theme-color" content="#551b24" /></Head><div className="app"><aside className="sidebar"><Brand /><div className="menuLabel">MENU PRINCIPAL</div><nav>{nav.map(([label, icon]) => <button key={label} className={`navItem ${page === label ? 'selected' : ''}`} onClick={() => label === 'Novo pedido' ? startNew() : setPage(label)}><span>{icon}</span>{label}</button>)}</nav><div className="sideBottom"><b>{user.username}</b><small>Administrador</small><button className="navItem" onClick={() => setPage('Trocar senha')}>⚙ Trocar senha</button><button className="navItem" onClick={signOut}>↪ Sair</button></div></aside><main className="main"><header className="topbar"><div><small>FEIJOADA DO FREITAS</small><h1>{page}</h1></div><div className="topActions"><span>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span><button aria-label="Atualizar" onClick={() => loadOrders().then(() => setNotice('Dados atualizados.')).catch(err => setError(err.message))}>⟳</button></div></header>
    {error && <div className="error dismiss" onClick={() => setError('')}>{error} ×</div>}{notice && <div className="success dismiss" onClick={() => setNotice('')}>{notice} ×</div>}
    {page === 'Visão geral' && <><div className="sectionHead"><div><h2>Resumo do negócio</h2><p>Acompanhe os pedidos e recebimentos.</p></div><button className="primary" onClick={startNew}>＋ Novo pedido</button></div><div className="stats">{[['Pedidos totais', orders.length, '▤'], ['Unidades vendidas', totals.units, '♨'], ['Faturamento ativo', money(totals.revenue), 'R$'], ['Total recebido', money(totals.received), '✓'], ['Valores pendentes', money(totals.pending), '◷'], ['Pagos', paidOrders.length, '✓'], ['Pendentes', pendingOrders.length, '◷'], ['A conferir', orders.filter(order => order.conference_status === 'A conferir').length, '…'], ['Verificados', orders.filter(order => order.conference_status === 'Verificado').length, '✓'], ['Cancelados', orders.filter(order => order.conference_status === 'Cancelado').length, '×'], ['Entregas', deliveries.length, '⇢'], ['Retiradas', pickups.length, '⌂'], ['Presentes', gifts.length, '♡']].map(([label, value, icon]) => <article className="stat" key={label}><span className="statIcon">{icon}</span><div><small>{label}</small><b>{value}</b></div></article>)}</div><div className="twoCols"><section className="panel"><h3>Faturamento por período</h3>{chartEntries.length ? <div className="chart">{chartEntries.map(([date, value]) => <div className="bar" key={date} title={`${date}: ${money(value)}`}><b>{money(value)}</b><i style={{ height: `${Math.max(8, value / maxRevenue * 100)}%` }} /><small>{date === 'Sem data' ? date : date.slice(5).split('-').reverse().join('/')}</small></div>)}</div> : <Empty>Os dados do gráfico serão exibidos quando houver pedidos.</Empty>}</section><section className="panel"><h3>Situação dos pedidos</h3>{orders.length ? ['Verificado', 'A conferir', 'Cancelado'].map(status => { const count = orders.filter(order => order.conference_status === status).length; return <div className="statusRow" key={status}><span>{status}</span><b>{count}</b><progress max={orders.length} value={count} /></div>; }) : <Empty>Sem pedidos para exibir.</Empty>}</section></div><section className="panel"><div className="sectionHead"><h3>Pedidos recentes</h3><button className="textButton" onClick={() => setPage('Pedidos')}>Ver todos →</button></div><OrderTable orders={orders.slice(0, 5)} onEdit={startEdit} onDelete={removeOrder} /></section></>}
    {page === 'Pedidos' && <section className="panel"><div className="sectionHead"><div><h2>Gerenciamento de pedidos</h2><p>Pesquise, filtre e gerencie os pedidos.</p></div><button className="primary" onClick={startNew}>＋ Novo pedido</button></div><div className="filters"><input placeholder="Pesquisar cliente" value={query} onChange={event => setQuery(event.target.value)} /><input aria-label="Data prevista" type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} /><select value={payFilter} onChange={event => setPayFilter(event.target.value)}><option>Todos</option><option>Pago</option><option>Pendente</option></select><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option>Todos</option><option>A conferir</option><option>Verificado</option><option>Cancelado</option></select><select value={modalityFilter} onChange={event => setModalityFilter(event.target.value)}><option>Todas</option><option>Entrega</option><option>Retirada</option><option>Presente</option></select></div><OrderTable orders={filteredOrders} onEdit={startEdit} onDelete={removeOrder} /></section>}
    {page === 'Novo pedido' && <form onSubmit={saveOrder}><h2>{editing ? 'Editar pedido' : 'Novo pedido'}</h2><div className="formGrid"><section className="panel"><h3>Dados do cliente</h3><label>Nome do cliente *<input required maxLength="120" value={form.customer_name} onChange={event => updateForm('customer_name', event.target.value)} /></label><label>Telefone<input type="tel" value={form.phone || ''} onChange={event => updateForm('phone', event.target.value)} /></label><label>Observações<textarea rows="3" value={form.notes || ''} onChange={event => updateForm('notes', event.target.value)} /></label></section><section className="panel"><h3>Informações do pedido</h3><div className="formGrid two"><label>Quantidade *<input type="number" min="1" step="1" required value={form.quantity} onChange={event => updateForm('quantity', event.target.value)} /></label><label>Valor unitário<input type="number" min="0" step="0.01" value={form.unit_price} onChange={event => updateForm('unit_price', event.target.value)} /></label></div><label>Valor total (R$)<input type="number" min="0" step="0.01" required value={form.total} onChange={event => updateForm('total', event.target.value)} /></label><div className="formGrid two"><label>Data do pedido<input type="date" required value={form.order_date || ''} onChange={event => updateForm('order_date', event.target.value)} /></label><label>Data prevista<input type="date" value={form.due_date || ''} onChange={event => updateForm('due_date', event.target.value)} /></label></div></section><section className="panel"><h3>Entrega e pagamento</h3><label>Modalidade<select value={form.modality} onChange={event => updateForm('modality', event.target.value)}><option>Entrega</option><option>Retirada</option><option>Presente</option></select></label><label>Forma de pagamento<select value={form.payment_method} onChange={event => updateForm('payment_method', event.target.value)}><option>Pix</option><option>Dinheiro</option></select></label><label>Pagamento<select value={form.payment_status} onChange={event => updateForm('payment_status', event.target.value)}><option>Pago</option><option>Pendente</option></select></label></section><section className="panel"><h3>Conferência</h3><label>Situação<select value={form.conference_status} onChange={event => updateForm('conference_status', event.target.value)}><option>A conferir</option><option>Verificado</option><option>Cancelado</option></select></label><p className="muted">Pedidos cancelados ficam fora dos totais financeiros ativos.</p></section></div><div className="formActions"><button type="button" className="secondary" onClick={() => setPage('Pedidos')}>Cancelar</button><button className="primary">{editing ? 'Salvar alterações' : 'Salvar pedido'}</button></div></form>}
    {page === 'Entregas' && <><div className="sectionHead"><div><h2>Controle de entregas e retiradas</h2><p>Pedidos ativos agrupados por modalidade.</p></div><label>Data prevista<input type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} /></label></div><div className="stats three">{[['Entregas', deliveries], ['Retiradas', pickups], ['Presentes', gifts]].map(([label, list]) => <article className="stat" key={label}><span className="statIcon">⇢</span><div><small>{label}</small><b>{list.length} pedidos</b></div></article>)}</div><div className="threeCols">{[['Entregas', deliveries], ['Retiradas', pickups], ['Presentes', gifts]].map(([label, list]) => <section className="panel" key={label}><h3>{label} ({list.filter(order => !dateFilter || order.due_date === dateFilter).length})</h3>{list.filter(order => !dateFilter || order.due_date === dateFilter).map(order => <article className="delivery" key={order.id}><b>{order.customer_name}</b><p>{order.quantity} unidade(s) · {order.due_date || 'Sem data prevista'}</p><p>{order.notes || 'Sem observações'}</p><Badge>{order.payment_status}</Badge> <Badge>{order.conference_status}</Badge><button className="textButton" onClick={() => startEdit(order)}>Editar</button></article>)}</section>)}</div></>}
    {page === 'Financeiro' && <><div className="sectionHead"><div><h2>Controle financeiro</h2><p>Totais calculados a partir dos pedidos ativos.</p></div><label>Período desde<input type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} /></label></div><div className="stats">{[['Faturamento total', sum(visibleForPeriod)], ['Total recebido', sum(paidForPeriod)], ['Total pendente', sum(visibleForPeriod.filter(order => order.payment_status === 'Pendente'))], ['Recebido via Pix', sum(paidForPeriod.filter(order => order.payment_method === 'Pix'))], ['Recebido em dinheiro', sum(paidForPeriod.filter(order => order.payment_method === 'Dinheiro'))]].map(([label, value]) => <article className="stat" key={label}><span className="statIcon">R$</span><div><small>{label}</small><b>{money(value)}</b></div></article>)}</div><section className="panel"><h3>Pagamentos dos pedidos</h3><div className="filters"><select value={payFilter} onChange={event => setPayFilter(event.target.value)}><option>Todos</option><option>Pago</option><option>Pendente</option></select></div><OrderTable orders={visibleForPeriod.filter(order => payFilter === 'Todos' || order.payment_status === payFilter)} onEdit={startEdit} onDelete={removeOrder} finance /></section></>}
    <footer>Feijoada do Freitas · Gestão de pedidos e financeiro</footer></main></div></>;
}

function OrderTable({ orders, onEdit, onDelete, finance = false }) {
  if (!orders.length) return <Empty />;
  return <div className="tableWrap"><table><thead><tr><th>Cliente</th><th>Quantidade</th><th>Valor total</th>{!finance && <th>Modalidade</th>}<th>Data</th><th>Pagamento</th>{!finance && <th>Conferência</th>}<th>Ações</th></tr></thead><tbody>{orders.map(order => <tr key={order.id}><td><b>{order.customer_name}</b>{order.phone && <small>{order.phone}</small>}</td><td>{order.quantity} un.</td><td>{money(order.total)}</td>{!finance && <td>{order.modality}</td>}<td>{order.order_date ? new Date(`${order.order_date}T12:00:00`).toLocaleDateString('pt-BR') : '—'}</td><td><Badge>{order.payment_status}</Badge></td>{!finance && <td><Badge>{order.conference_status}</Badge></td>}<td className="actions"><button title="Visualizar" onClick={() => window.alert(`${order.customer_name}\n${order.quantity} unidade(s) · ${money(order.total)}\n${order.modality} · ${order.payment_status}\n${order.notes || 'Sem observações'}`)}>◉</button><button title="Editar" onClick={() => onEdit(order)}>✎</button><button title="Excluir" onClick={() => onDelete(order.id)}>⌫</button></td></tr>)}</tbody></table></div>;
}

const styles = `
:root{--wine:#551b24;--wine-light:#702b36;--gold:#c89b48;--bg:#f5f6f8;--ink:#25272c;--muted:#777d87;--line:#e9eaed}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}button,input,select,textarea{font:inherit}button{cursor:pointer}.app{min-height:100vh}.sidebar{position:fixed;inset:0 auto 0 0;width:245px;background:#35151b;color:#fff;padding:25px 16px;display:flex;flex-direction:column;z-index:2}.brand{display:flex;align-items:center;gap:12px;font-size:13px;font-weight:700;letter-spacing:1px;line-height:1.3}.brand b{color:#e0bb70}.brandIcon{font-size:28px}.menuLabel{margin:38px 10px 12px;color:#c1b2b4;font-size:10px;letter-spacing:1px}.sidebar nav{display:grid;gap:5px}.navItem{border:0;background:none;color:#ddd0d1;text-align:left;padding:11px;border-radius:8px;display:flex;gap:12px;align-items:center}.navItem:hover,.navItem.selected{background:#702b36;color:#fff}.sideBottom{margin-top:auto;border-top:1px solid #ffffff25;padding-top:16px;display:grid;gap:6px}.sideBottom small{color:#cfbfc1}.main{margin-left:245px;padding:26px 32px;max-width:1800px}.topbar,.sectionHead{display:flex;align-items:center;justify-content:space-between;gap:15px}.topbar{margin-bottom:25px}.topbar small{color:var(--wine);font-weight:700;letter-spacing:1px}.topbar h1{margin:3px 0;font-size:25px}.topActions{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:12px;text-transform:capitalize}.topActions button{height:36px;width:36px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--wine);font-size:20px}.sectionHead{margin:0 0 15px}.sectionHead h2,.panel h3{margin:0 0 3px}.sectionHead p,.muted{margin:0;color:var(--muted);font-size:12px}.primary{background:var(--wine);color:#fff;border:0;border-radius:8px;padding:10px 15px;font-weight:650}.primary:hover{background:var(--wine-light)}.full{width:100%;margin:8px 0 14px}.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:11px;margin:14px 0}.stats.three{grid-template-columns:repeat(3,minmax(0,1fr))}.stat,.panel{background:#fff;border:1px solid #ececef;border-radius:10px;box-shadow:0 2px 8px #1111}.stat{padding:14px;display:flex;align-items:center;gap:10px;min-width:0}.statIcon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;background:#f4e9eb;color:var(--wine);font-weight:700}.stat small,.stat b{display:block}.stat small{color:var(--muted);font-size:10px}.stat b{font-size:15px;overflow-wrap:anywhere}.panel{padding:17px;margin:13px 0;min-width:0}.panel h3{font-size:15px}.twoCols{display:grid;grid-template-columns:1.4fr 1fr;gap:13px}.chart{height:180px;display:flex;align-items:end;gap:12px;padding:15px 3px 0;border-bottom:1px solid var(--line)}.bar{height:100%;flex:1;min-width:24px;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:5px}.bar b{font-size:8px;color:var(--muted);font-weight:500;overflow:hidden;max-width:100%}.bar i{width:min(28px,70%);min-height:5px;background:linear-gradient(#c89b48,#702b36);border-radius:5px 5px 0 0}.bar small{font-size:9px;color:var(--muted);white-space:nowrap}.statusRow{display:grid;grid-template-columns:1fr auto;gap:8px;margin:14px 0}.statusRow span,.statusRow b{font-size:12px}.statusRow progress{grid-column:1/3;width:100%;height:8px;accent-color:var(--wine)}.tableWrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left;white-space:nowrap}th,td{padding:11px 9px;border-bottom:1px solid #eff0f2}th{background:#fafafa;font-size:10px;color:var(--muted);text-transform:uppercase}td{font-size:12px;color:#555}td b{color:#292b30}td small{display:block;color:var(--muted)}.badge{display:inline-block;border-radius:18px;padding:4px 8px;background:#eee;font-size:10px}.badge.pago,.badge.verificado{background:#e5f3ed;color:#267458}.badge.pendente,.badge.a-conferir{background:#fff2df;color:#a86617}.badge.cancelado{background:#fbe9e9;color:#b3444b}.actions{display:flex;gap:4px}.actions button{border:1px solid var(--line);border-radius:5px;background:#fff;padding:4px 7px}.filters{display:flex;gap:8px;margin:12px 0;flex-wrap:wrap}.filters input,.filters select,.sectionHead input{border:1px solid var(--line);border-radius:7px;background:#fff;padding:9px}.filters input:first-child{flex:1;min-width:170px}.formGrid{display:grid;grid-template-columns:1fr 1fr;gap:0 13px}.formGrid.two{grid-template-columns:1fr 1fr}.formGrid .panel h3{margin-bottom:14px}.formGrid label,.loginCard label{display:grid;gap:6px;margin-bottom:12px;font-size:11px;color:#50535a}.formGrid input,.formGrid select,.formGrid textarea,.loginCard input{width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:7px;background:#fff}.formActions{display:flex;justify-content:flex-end;gap:9px;margin:12px 0}.secondary{border:1px solid var(--line);border-radius:8px;background:#fff;padding:9px 14px}.threeCols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.delivery{border:1px solid var(--line);border-radius:8px;padding:11px;margin:10px 0}.delivery p{font-size:11px;color:var(--muted);margin:7px 0}.textButton{border:0;background:none;color:var(--wine);font-weight:650}.empty{padding:25px;text-align:center;color:#888}.empty p{font-size:12px}.login{min-height:100vh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 80% 10%,#893a43,transparent 42%),linear-gradient(135deg,#35151b,#551b24)}.loginCard{width:min(410px,100%);background:#fff;border-radius:14px;padding:30px;box-shadow:0 20px 60px #0005}.loginCard .brand{justify-content:center;color:var(--wine);margin-bottom:25px}.loginCard h1,.loginCard>p{text-align:center}.loginCard h1{font-size:21px;margin:0}.loginCard>p{color:var(--muted);font-size:12px;margin:5px 0 22px}.loginCard label{font-size:12px}.password{position:relative}.password input{padding-right:70px}.password button{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;background:none;color:var(--wine);font-size:10px}.loginCard>small{display:block;text-align:center;color:var(--muted);font-size:10px}.error,.success{padding:10px 12px;border-radius:7px;margin:10px 0;font-size:12px}.error{background:#fff0f0;color:#a5363c}.success{background:#ebf7f1;color:#267458}.dismiss{cursor:pointer}.loading{min-height:100vh;display:grid;place-items:center;color:var(--muted)}footer{text-align:center;color:#999;font-size:10px;padding:18px}
@media(max-width:1200px){.stats{grid-template-columns:repeat(3,minmax(0,1fr))}.main{padding:22px}}
@media(max-width:800px){.sidebar{position:sticky;inset:0 0 auto;width:100%;padding:12px}.sidebar>.brand{margin-bottom:9px}.menuLabel,.sideBottom{display:none}.sidebar nav{display:flex;overflow:auto}.navItem{white-space:nowrap;padding:8px;font-size:11px}.main{margin:0;padding:17px 13px}.twoCols{grid-template-columns:1fr}.threeCols{grid-template-columns:1fr 1fr}.topActions>span{display:none}}
@media(max-width:520px){.stats,.stats.three{grid-template-columns:1fr 1fr;gap:7px}.stat{padding:10px 8px;gap:7px}.statIcon{width:30px;height:30px}.stat small{font-size:9px}.stat b{font-size:12px}.formGrid,.formGrid.two{grid-template-columns:1fr}.threeCols{grid-template-columns:1fr}.sectionHead{align-items:flex-start}.topbar h1{font-size:21px}.panel{padding:13px}.loginCard{padding:24px 19px}}
`;
Home.getLayout = page => <><style jsx global>{styles}</style>{page}</>;
