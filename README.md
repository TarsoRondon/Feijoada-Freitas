# Feijoada do Freitas — Sistema de Gestão

Aplicação web administrativa para gerenciar pedidos, clientes, entregas/retiradas e pagamentos da Feijoada do Freitas. A interface Next.js é responsiva, está em português brasileiro e usa o Supabase/PostgreSQL para persistência.

## Funcionalidades implementadas

- Login administrativo, sessão em cookie `HttpOnly` e troca obrigatória da senha inicial.
- Painel com indicadores, gráfico de faturamento, situação dos pedidos e pedidos recentes, alimentados pelos pedidos consultados no Supabase.
- Cadastro e edição de pedidos, cálculo automático do total a partir da quantidade e do valor unitário, pesquisa por cliente e filtros de pagamento, conferência e data prevista.
- Visualização dos pedidos, exclusão com confirmação e estados coloridos.
- Organização de pedidos ativos por entrega, retirada e presente, com filtro por data prevista.
- Resumo financeiro de pedidos ativos e pagos, incluindo totais por Pix e dinheiro.
- Layout responsivo e cabeçalhos básicos de segurança.

Pedidos cancelados são excluídos dos totais ativos e da lista de entregas. O código não inclui dados fictícios ou registros de clientes.

## Requisitos

- Node.js compatível com Next.js 14 e npm.
- Projeto Supabase configurado com o schema deste repositório.
- Variáveis de ambiente locais ou configuradas no projeto Vercel.

## Configuração do Supabase

1. Crie um projeto no Supabase.
2. Execute o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor.
3. Obtenha a URL e a chave `service_role` nas configurações de API do projeto.

> Se o banco já contém uma tabela `orders` ou registros anteriores, faça um backup e verifique seu schema antes de executar. `CREATE TABLE IF NOT EXISTS` não transforma automaticamente uma tabela preexistente. Não substitua nem apague pedidos existentes; adapte o schema com uma migração revisada quando necessário.

A chave `service_role` tem privilégios elevados: use-a somente no servidor. Nunca a inclua no navegador, em variável `NEXT_PUBLIC_` ou em commits.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e informe valores privados:

| Variável | Descrição |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço secreta, usada apenas pelas APIs do servidor. |
| `SESSION_SECRET` | Segredo aleatório de pelo menos 32 caracteres. |
| `ADMIN_USERNAME` | Usuário inicial (padrão: `admin`). |
| `ADMIN_INITIAL_PASSWORD` | Senha temporária do primeiro acesso. |

A conta inicial só é criada no primeiro login válido se ainda não existir usuário administrador no banco. Após o primeiro acesso, o sistema exige senha nova com no mínimo 8 caracteres. Remova `ADMIN_INITIAL_PASSWORD` do ambiente de produção depois de validar a troca.

## Executar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`. Para compilar e executar em modo de produção local:

```bash
npm run build
npm start
```

## Publicar na Vercel

1. Importe `TarsoRondon/Feijoada-Freitas` na Vercel usando a branch `copilot/paineis-feijoada` para validar a implementação.
2. Configure as variáveis de ambiente no escopo Production (e Preview, se necessário).
3. Confira se o schema do Supabase foi aplicado com segurança e faça o deploy.
4. Teste login, troca de senha e operações com pedidos antes de usar dados reais.

A aplicação depende da configuração do proprietário no Supabase e Vercel; o código não fica publicamente operacional até essas etapas serem concluídas.

## Dados anteriores e privacidade

Não há arquivo de importação de pedidos anteriores incluído nesta branch. Não invente nem publique dados de clientes. Se houver um arquivo local privado, valide seu formato, faça backup e importe apenas depois de preparar e conferir o mapeamento para a tabela `orders`. Arquivos `.env*` (exceto `.env.example`) e `importacao_inicial_local.json` estão excluídos pelo `.gitignore`.

## Limitações e segurança

- Esta versão atende um único administrador e não implementa 2FA.
- A confirmação da senha é validação, não autenticação multifator.
- A conexão usa a chave Supabase de serviço somente nas APIs de servidor; proteja as variáveis do projeto e limite o acesso administrativo.
- Ainda é necessário configurar manualmente o Supabase/Vercel e testar as credenciais e o schema reais. Não foi possível executar build ou testes de integração contra serviços externos neste ambiente.
