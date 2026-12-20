-- Seed de DEMONSTRAÇÃO do Personal Training Hub.
-- Todos os dados abaixo são FICTÍCIOS (nomes, telefones, valores e objetivos
-- inventados para vitrine). Nunca rode em banco com dados reais de alunos.
-- Uso: depois das migrations, num projeto Supabase de desenvolvimento:
--   supabase db execute --file supabase/seed-demo.sql
-- ou cole no SQL Editor do projeto de desenvolvimento.
-- Conta demo do aluno: o login do aluno usa o cadastro criado pelo admin;
-- crie a senha demo pela tela de alunos após rodar este seed e NÃO reutilize
-- essa senha fora da demonstração local.

insert into public.planos (nome, descricao, preco_mensal, beneficios, ordem, ativo)
values
  ('Demo Mensal', 'Plano fictício para demonstração', 149.90, '["Treino personalizado (demo)", "Check-in no app (demo)"]'::jsonb, 1, true),
  ('Demo Trimestral', 'Plano fictício para demonstração', 129.90, '["Treino personalizado (demo)", "Avaliação mensal (demo)"]'::jsonb, 2, true)
on conflict do nothing;

insert into public.academias (nome, endereco, lat, lng, raio_metros, ativo)
values ('Academia Demo Central', 'Rua Exemplo, 100 - São Paulo/SP (fictício)', -23.5505, -46.6333, 300, true)
on conflict do nothing;

insert into public.alunos (id, nome, telefone, valor_mensalidade, dia_vencimento, status, objetivo, observacoes)
values
  ('demo-ana', 'Ana Demo', '11999990001', 149.90, 10, 'ativo', 'Objetivo fictício de demonstração', 'Registro fictício, sem dados reais de saúde.'),
  ('demo-bruno', 'Bruno Demo', '11999990002', 129.90, 10, 'ativo', 'Objetivo fictício de demonstração', 'Registro fictício, sem dados reais de saúde.')
on conflict (id) do nothing;

insert into public.treinos (aluno_id, treino)
values
  ('demo-ana', '{"segunda": ["Agachamento demo 3x10", "Supino demo 3x10"]}'::jsonb),
  ('demo-bruno', '{"terca": ["Remada demo 3x12", "Prancha demo 3x40s"]}'::jsonb)
on conflict (aluno_id) do nothing;

insert into public.pagamentos (aluno_id, mes_referencia, valor, vencimento, status)
values
  ('demo-ana', to_char(current_date, 'YYYY-MM'), 149.90, (date_trunc('month', current_date) + interval '9 days')::date, 'pendente'),
  ('demo-bruno', to_char(current_date, 'YYYY-MM'), 129.90, (date_trunc('month', current_date) + interval '9 days')::date, 'pendente')
on conflict (aluno_id, mes_referencia) do nothing;
