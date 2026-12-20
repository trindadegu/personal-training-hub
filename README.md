# Personal Training Hub

Plataforma web para um personal trainer gerenciar alunos, planos, treinos,
check-ins, frequência e financeiro, com área do aluno para acompanhar treino,
histórico, anotações e pagamentos. Projeto de portfólio em evolução para uso
real, construído com React, TypeScript, TanStack Start, Supabase e Stripe
(sandbox).

![Página inicial](docs/screenshots/home.png)

![Login](docs/screenshots/login.png)

> Prints gerados localmente com ambiente fictício. Dados de demonstração são
> inventados; nenhum dado real de aluno aparece neste repositório.

## Problema que resolve

Um personal trainer com vários alunos precisa sair da planilha e do WhatsApp
solto: quem pagou, quem treinou, qual treino cada aluno segue, frequência da
semana e do mês, planos e academias onde o check-in vale. O aluno, por outro
lado, quer ver o treino da semana, registrar presença e pagar a mensalidade
sem depender de mensagem manual.

## Funcionalidades

### Área do administrador/personal

- Dashboard com indicadores de alunos, frequência e financeiro
- Cadastro e detalhe de alunos, com plano, meta de frequência e observações
- Planos de assinatura e academias com geolocalização e raio de check-in
- Editor de treinos por aluno, treino padrão e importação com prévia de PDF/CSV/Excel (.xls/.xlsx), com arquivo original opcionalmente anexado ao aluno
- Lista e controle de check-ins
- Financeiro: receitas, despesas, despesas recorrentes e mensalidades
- Configurações e contato do administrador

### Área do aluno

- Início com treino da semana e progresso
- Check-in por GPS: localiza o aluno, combina academias cadastradas e próximas
  do mapa, seleciona a mais próxima dentro do raio e valida a distância no
  servidor; se a localização estiver bloqueada, mostra instruções por aparelho
  e botão para tentar novamente
- Balão de atendimento com telefone/WhatsApp do personal em toda a área do aluno
- Histórico de treinos concluídos
- Anotações pessoais
- Pagamentos com checkout Stripe em modo sandbox
- Perfil

### Página pública

- Landing page de apresentação com captação e acesso à conta

## Stack

- **Front-end/SSR:** React 19, TypeScript, TanStack Start, TanStack Router,
  TanStack Query, Vite, Tailwind CSS, componentes Radix/shadcn
- **Back-end:** server functions do TanStack Start, validação com Zod
- **Banco:** Supabase/PostgreSQL, migrations SQL versionadas em
  `supabase/migrations/`, RLS habilitado e acesso administrativo somente no
  servidor
- **Pagamentos:** Stripe Checkout embutido e webhook idempotente (sandbox)
- **Outros:** Leaflet (mapa), Recharts (gráficos), jsPDF (PDFs), date-fns

## Arquitetura

```text
Navegador
  -> rotas TanStack (público, /admin, /aluno)
  -> server functions (src/lib/api/*.functions.ts)
       -> valida sessão admin/aluno e propriedade dos dados
       -> Supabase com chave administrativa (somente servidor)
       -> Stripe sandbox (checkout e webhook)
```

Decisões importantes:

- A chave administrativa do Supabase nunca vai para o navegador; o cliente
  usa apenas a chave pública.
- Sessões de admin e aluno são cookies `httpOnly` separados, assinados com
  `SESSION_SECRET` próprio, independente da chave do banco, com
  `SameSite=Lax` no deploy same-site da Vercel.
- Aluno só acessa os próprios dados: as server functions conferem a sessão
  contra o `alunoId` pedido (`src/lib/policy.ts` concentra as regras puras
  testáveis de isolamento, check-in e webhook).
- Webhook de pagamento valida assinatura, é idempotente e evita lançamento
  financeiro duplicado.
- Hospedagem escolhida: **Vercel** com Nitro no preset `vercel`
  (`vite.config.ts` e `vercel.json`). Configuração antiga de Cloudflare foi
  removida para não confundir o deploy.

## Como rodar localmente

Pré-requisitos: Node.js 20+ e um projeto Supabase de **desenvolvimento**.

```bash
npm install
cp .env.example .env.local   # preencha com valores do seu ambiente
npm run dev
```

Banco de desenvolvimento:

1. Aplique as migrations de `supabase/migrations/` no projeto de
   desenvolvimento, na ordem dos arquivos.
2. Troque a senha inicial do admin criada na primeira migration antes de
   qualquer uso real; ela é um placeholder de instalação.
3. Opcional: rode `supabase/seed-demo.sql` para criar planos, academia e
   alunos fictícios de demonstração. Crie a senha demo do aluno pela tela de
   alunos e não reutilize fora da demo local.

Verificações:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Variáveis de ambiente

Veja `.env.example` para a lista completa, sem valores reais. Resumo:

| Variável | Onde | Uso |
| --- | --- | --- |
| `SESSION_SECRET` | servidor | Assina cookies de sessão; obrigatório em produção, mín. 32 caracteres |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | servidor | Projeto Supabase e chave pública |
| `SUPABASE_SERVICE_ROLE_KEY` | servidor | Chave administrativa; nunca no navegador |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` | navegador | Versão pública do Supabase |
| `VITE_PAYMENTS_CLIENT_TOKEN` | navegador | Token público do checkout Stripe |
| `STRIPE_SANDBOX_API_KEY` / `PAYMENTS_SANDBOX_WEBHOOK_SECRET` | servidor | Stripe em modo teste |
| `STRIPE_LIVE_API_KEY` / `PAYMENTS_LIVE_WEBHOOK_SECRET` | servidor | Somente produção real, após revisão |
| `LOVABLE_API_KEY` | servidor | Opcional, só no ambiente Lovable |

## Testes

`npm test` roda 10 testes unitários sem serviços reais: isolamento entre
alunos, permissão de check-in, Haversine, webhook de pagamento e importação
de treinos CSV/PDF estruturado (cabeçalhos, validação, substituir/acrescentar). Nenhum teste chama Supabase ou Stripe
de verdade. Testes de integração ponta a ponta com banco de desenvolvimento
são uma pendência conhecida.

## Segurança e limitações honestas

- Pagamentos estão em **sandbox**; não usar com dinheiro real sem revisão
  completa de checkout, webhook, reembolso e conciliação.
- Dados de alunos podem incluir saúde e financeiro: em demonstração, use
  somente dados fictícios; em produção, revise LGPD, retenção e acesso.
- Chaves que já tenham sido expostas em versões anteriores devem ser
  consideradas vazadas e **rotacionadas** no Supabase/Stripe, assim como a
  senha inicial do admin.
- O lint passa sem erros; restam warnings de `any` em pontos legados de
  integração com o Supabase, para tipagem gradual.
- A dependência Nitro ainda é beta; validar o deploy na Vercel antes de
  depender dela em produção.
- Sem Supabase/Stripe configurados, as telas públicas abrem, mas login,
  dados e pagamentos não funcionam.

## Deploy futuro (não executado nesta vitrine)

1. Criar projeto Supabase de produção separado e aplicar migrations.
2. Rotacionar todas as chaves e definir `SESSION_SECRET` forte na Vercel.
3. Configurar variáveis de ambiente na Vercel e webhook Stripe apontando
   para `/api/public/payments/webhook?env=sandbox` ou `env=live`.
4. Rodar typecheck, lint, testes e build; testar login, check-in e
   pagamento sandbox ponta a ponta.
5. Só então considerar chaves live do Stripe.

## O que aprendi

- Separar sessão, banco e pagamento em segredos independentes facilita
  rotação e reduz impacto de vazamento.
- Regra de negócio pura e testável evita depender de serviço externo para
  validar isolamento e check-in.
- Webhook precisa ser idempotente desde o primeiro dia.
- README, seed fictício e prints fazem o projeto ser avaliável em minutos.


## Atualização de check-in/importação (20/12/2026)

Antes de publicar esta versão, aplique a migration
`supabase/migrations/20261220120000_checkin_localizacao_e_arquivos_treino.sql`
no Supabase do ambiente. Ela adiciona `academia_id`, `gym_source` e
`accuracy_m` aos check-ins e garante o bucket privado `treino-pdfs` com até
12 MB para PDF, CSV e Excel. Sem essa migration, o novo check-in e o upload
de planilhas podem falhar no banco/storage.

Formato recomendado para importação: colunas `dia; foco; exercício; séries;
repetições; vídeo`. A tela do personal oferece modelo CSV, prévia, erros por
linha e escolha entre substituir ou acrescentar ao treino atual. PDF com texto
estruturado em colunas pode ser importado; PDF escaneado/foto sem OCR pode ser
anexado ao aluno, mas não é convertido automaticamente.
