# Feijoada do Freitas — Sistema de gestão

Painel privado, em português, para pedidos, conferência, entregas/retiradas e financeiro. Funciona no computador e no celular (menu inferior, cartões e botão "+" para novo pedido).

**Stack:** Next.js 14 (API Routes) · Supabase PostgreSQL · Vercel · bcrypt + sessão JWT em cookie HttpOnly.

## O que tem
- **Visão geral:** faturamento, recebido, a receber, unidades, progresso de entregas, anel de pagamentos, modalidades, unidades por data, maiores pedidos, próximas saídas e pedidos recentes.
- **Pedidos:** busca, filtros, ordenação, editar, verificar, marcar pago, excluir (com confirmação) e exportar CSV.
- **Novo pedido:** cálculo automático do total (editável).
- **Entregas e retiradas:** agenda por data em "comandas", marcar como entregue, botões WhatsApp e Cobrar (mensagem pronta) e impressão.
- **App no celular:** pode ser adicionado à tela inicial (Safari: Compartilhar → Adicionar à Tela de Início).
- **Financeiro:** totais, recebido por Pix/dinheiro e movimentação filtrável.
- **Segurança:** login único de administrador, troca obrigatória da senha inicial (mín. 8 caracteres), bloqueio de 15 min após 5 tentativas erradas, RLS ligado no banco e cabeçalhos de segurança.

> Repetir a nova senha é confirmação, não 2FA. Não há segundo fator por código.

## Rodar localmente
```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000  (usuário: admin / senha inicial do .env)
```
Sem Supabase configurado, usa `data/local-db.json` (somente desenvolvimento).

## Banco de dados (Supabase)
Execute `supabase/schema.sql` no SQL Editor. Cria `orders` (com `delivered`/`delivered_at`), `admin_credentials`, `login_attempts` e a view `resumo_financeiro`, com RLS ligado e **sem policies** — só o servidor (chave `service_role`) acessa.

## Publicar na Vercel
Variáveis de ambiente do projeto:

| Variável | Valor |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | chave `service_role` (nunca no navegador/GitHub) |
| `SESSION_SECRET` | texto aleatório com 32+ caracteres |
| `ADMIN_USERNAME` | `admin` (ou outro) |
| `ADMIN_INITIAL_PASSWORD` | 1 a 4 caracteres; remova depois da primeira troca de senha |

## Privacidade
`data/`, `dados-privados/` e `.env*` estão no `.gitignore`. **O repositório é público: nunca envie dados de clientes.**
