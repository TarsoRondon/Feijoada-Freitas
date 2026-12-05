# Requisitos consolidados — Feijoada do Freitas

Este documento reúne as decisões e pedidos feitos durante o desenvolvimento do sistema.

## Objetivo

Ter um sistema privado de gestão da Feijoada do Freitas, acessível pelo navegador do computador e do celular, com pedidos, conferência, entregas/retiradas, pagamentos e painel de cálculos automáticos.

## Navegação e telas

O sistema tem cinco áreas principais no menu:

1. **Visão geral / Painel:** indicadores gerais, pedidos recentes, valores, unidades, conferência, entregas, retiradas e presentes.
2. **Pedidos:** listagem, pesquisa, filtros, edição, verificação, alteração do pagamento e exclusão confirmada.
3. **Novo pedido:** formulário com os campos existentes no controle anterior, em formato de cadastro.
4. **Entregas e retiradas:** organização por modalidade, data e orientação.
5. **Financeiro:** faturamento ativo, recebido, pendente e meios de pagamento.

Telas auxiliares de acesso: login e troca de senha.

## Campos do pedido

- Nome do cliente.
- Telefone/WhatsApp (opcional).
- Quantidade de unidades.
- Valor unitário e valor total.
- Modalidade: Entrega, Retirada ou Presente.
- Data do pedido.
- Data prevista para entrega/retirada.
- Descrição do pedido.
- Orientação para entrega/retirada.
- Observações adicionais.
- Conferência: A conferir, Verificado ou Cancelado.
- Pagamento: Pago ou Pendente.
- Forma de pagamento: Pix ou Dinheiro (ou não informada).

## Regras de cálculo

- Pedidos cancelados ficam fora do faturamento ativo, valores a receber, entregas e unidades ativas.
- O valor recebido soma apenas pedidos ativos marcados como Pago.
- O valor pendente soma apenas pedidos ativos marcados como Pendente.
- Valores por Pix e Dinheiro consideram apenas pagamentos marcados como Pago.
- Quantidade de unidades é a soma das quantidades dos pedidos ativos.
- O painel distingue pedidos cadastrados (incluindo cancelados) de pedidos ativos.

## Conferência e operação

- Todo pedido pode começar como A conferir.
- O administrador pode marcar como Verificado e voltar para A conferir.
- Cancelar um pedido não é o mesmo que excluir: o status Cancelado preserva o registro histórico.
- Excluir remove o registro e exige confirmação.
- O pagamento pode ser alternado entre Pago e Pendente na lista de pedidos.

## Acesso

- Apenas um administrador.
- Usuário inicial padrão `admin`.
- Senha inicial configurável de 1 a 4 caracteres.
- Primeiro acesso exige troca de senha.
- A tela de troca solicita senha atual, nova senha e repetição da nova senha.
- A nova senha exige pelo menos 8 caracteres.
- A senha é armazenada em hash; a sessão usa cookie HttpOnly.
- Repetir a senha é confirmação, não 2FA real. Um segundo fator por código não está implementado nesta versão.

## Design e experiência

- Interface em português brasileiro.
- Visual administrativo moderno, profissional e organizado.
- Paleta vinho/bordô, dourado, branco e cinza claro.
- Cartões de indicadores, tabelas, filtros, etiquetas de status e navegação clara.
- Responsividade para computador, tablet e iPhone.
- No celular, menu lateral recolhível e tabelas com rolagem horizontal.

## Hospedagem e dados

- Projeto preparado para Next.js e Vercel.
- Supabase/PostgreSQL para persistência em produção.
- Banco JSON local para desenvolvimento e prévia.
- A chave `service_role` do Supabase deve ficar somente em variável de ambiente do servidor.
- Dados pessoais de clientes e arquivos de importação ficam ignorados pelo Git.

## Dados migrados

A base inicial contém 28 pedidos, 41 unidades e R$ 1.400,00 em valores anotados. Os 6 pedidos anteriormente marcados como OK foram mantidos como Verificado. Pagamentos sem confirmação foram mantidos como Pendente. Datas não informadas continuam vazias.

## Repositório desejado

- Repositório: `TarsoRondon/Feijoada-Freitas`.
- Branch de trabalho: `copilot/paineis-feijoada`.
- Não desenvolver diretamente na `main`.
- Revisar e testar antes de mesclar para `main`.
