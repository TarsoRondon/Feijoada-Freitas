# Feijoada do Freitas — Sistema de Gestão

Painel administrativo responsivo para cadastrar e acompanhar pedidos, entregas/retiradas e pagamentos. Interface em português, com persistência no Supabase e publicação preparada para Vercel.

## O que já está implementado
- Login administrativo com sessão segura em cookie HttpOnly e troca obrigatória da senha inicial.
- Painel geral com indicadores e visualizações calculadas a partir dos pedidos salvos.
- Cadastro, edição, busca, filtros, consulta e exclusão de pedidos.
- Controle de entregas, retiradas e presentes, com filtro por data prevista.
- Resumo financeiro por forma e situação de pagamento.
- Layout responsivo para desktop, tablet e celular.

## Configuração
1. Crie um projeto no Supabase e execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor.
2. Configure as variáveis abaixo no ambiente local ou nas configurações do projeto Vercel:
   - `SUPABASE_URL`: URL do projeto.
   - `SUPABASE_SERVICE_ROLE_KEY`: chave de serviço secreta (somente servidor; nunca use `NEXT_PUBLIC_`).
   - `SESSION_SECRET`: segredo aleatório com no mínimo 32 caracteres.
   - `ADMIN_USERNAME`: nome de usuário inicial (padrão `admin`).
   - `ADMIN_INITIAL_PASSWORD`: senha temporária inicial.
3. Instale e execute:

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. A conta inicial é criada no primeiro login válido e será solicitado alterar a senha para uma senha de no mínimo 8 caracteres. Após confirmar o acesso, remova `ADMIN_INITIAL_PASSWORD` do ambiente de produção. Para publicar, importe o repositório na Vercel, configure as mesmas variáveis no escopo Production e faça o deploy.

## Segurança e dados
- A chave privilegiada do Supabase só é usada nas rotas do servidor. Não exponha credenciais em código, commits ou no navegador.
- O schema é novo; se já existir uma tabela `orders` com formato diferente, faça backup e adapte cuidadosamente as colunas antes de executar a migração. Não sobrescreva dados preexistentes.
- Configure backups privados e restrinja acesso ao projeto Supabase e Vercel. Arquivos `.env.local` e `importacao_inicial_local.json` estão ignorados pelo Git.
- A aplicação está preparada para um único administrador. Não oferece autenticação de dois fatores.

## Importação de dados
Não há arquivo de dados de clientes incluído. Importe dados existentes somente após validar o mapeamento e fazer backup do banco. Nunca publique informações pessoais de clientes.
