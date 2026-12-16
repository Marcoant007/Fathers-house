<div align="center">

**O site da igreja e o painel da equipe que mantém ele vivo.**

Agenda, avisos, ministérios, galeria e culto ao vivo, tudo editado por quem está no dia a dia, sem precisar de programador.

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?logo=tailwindcss&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?logo=prisma&logoColor=white)
![Neon](https://img.shields.io/badge/Neon_Postgres-00E599?logo=postgresql&logoColor=black)
![Clerk](https://img.shields.io/badge/Clerk-6C47FF?logo=clerk&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white)

<img src="docs/screenshots/home-hero.png" alt="Página inicial: título 'Uma casa firme, de portas abertas', card do próximo culto e faixa com os cultos da semana" width="100%" />

</div>

---

## O que tem aqui

### 🌐 Site público

| | |
|---|---|
| **Início** | Hero com o próximo culto, horários da semana, culto ao vivo, próximos eventos e avisos |
| **Agenda** | Eventos com data, local, link de inscrição e botão para salvar no calendário (`.ics`) |
| **Avisos** | O mural da semana, organizado por categoria |
| **Ministérios** | "Encontre seu lugar": cada ministério com sua página |
| **Galeria** | Álbuns de fotos, inclusive pastas públicas do Google Drive embutidas |
| **Culto ao vivo** | Qualquer link do YouTube (watch, `youtu.be`, live, shorts) vira um player na home |
| **Quem somos · Visite-nos · Contribua** | Páginas institucionais, com mapa e endereço |

<p align="center">
  <img src="docs/screenshots/eventos-avisos.png" alt="Seções 'Próximos eventos' com cards de data e 'Avisos da semana'" width="49%" />
  <img src="docs/screenshots/quem-somos-ministerios.png" alt="Seção 'Quem somos' e chips de ministérios em 'Encontre seu lugar'" width="49%" />
</p>

### 🔐 Painel da equipe (`/backstage`)

Eventos, avisos, galeria, ministérios, cultos, aparência, equipe e auditoria, tudo num lugar só.

<img src="docs/screenshots/painel.png" alt="Painel da equipe com menu lateral e lista de próximos eventos" width="100%" />

- **Papéis por ministério.** `ADMIN`, `MIDIA` e `LIDER`, e uma pessoa pode acumular vários: mídia em toda a igreja e líder de um ministério, por exemplo.
- **Fluxo de aprovação.** O conteúdo passa por `rascunho → pendente → publicado`.
- **Auditoria imutável.** Toda alteração fica registrada com o antes e o depois. Um trigger no Postgres impede editar ou apagar o histórico.
- **Duas camadas de acesso.** Login pelo Clerk (só por convite, não há cadastro público) mais um token do painel gerado pelo admin, guardado só como hash e revogável na hora.
- **Aparência sem código.** O admin escolhe a cor de destaque e o site recalcula a cor do texto para manter o contraste AA.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions), TypeScript strict |
| Estilo | Tailwind CSS v4 com design system próprio no site e shadcn/ui no painel |
| Banco | Neon Postgres via Prisma 7 (`@prisma/adapter-neon`) |
| Autenticação | Clerk |
| Imagens | Vercel Blob |
| Validação | Zod + React Hook Form |
| Testes | Vitest (unitários) e Playwright (e2e) |
| Deploy | Vercel |

**Como os dados fluem:** os Server Components leem via `src/lib/queries/*`. Toda escrita passa por uma Server Action em `src/lib/actions/*`, que valida com Zod, confere o papel no servidor, grava junto com a auditoria numa transação e revalida as páginas afetadas.

---

## Rodando localmente

**Pré-requisitos:** Node 20+, pnpm 10, um banco no [Neon](https://neon.tech) e uma aplicação no [Clerk](https://clerk.com).

```bash
pnpm install
cp .env.example .env.local   # preencha com suas chaves
pnpm prisma migrate deploy   # cria as tabelas
pnpm db:seed                 # dados de exemplo (opcional)
pnpm dev                     # http://localhost:3000
```

### Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Conexão com o Neon |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | Autenticação |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/login` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/backstage` |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Sincroniza usuários do Clerk com a equipe |
| `BLOB_READ_WRITE_TOKEN` | Upload de imagens |

> O primeiro admin é criado direto no Dashboard do Clerk. Os demais entram por convite, de dentro do painel.

### Scripts

```bash
pnpm dev          # servidor de desenvolvimento
pnpm build        # prisma generate + build de produção
pnpm lint         # eslint
pnpm test         # testes unitários (Vitest)
pnpm test:e2e     # testes ponta a ponta (Playwright)
pnpm prisma studio
```

---

## Google Analytics

O site usa o contêiner `GTM-MW7Q2KVK`, vinculado ao GA4 `G-HDQC91GPEC`. Os IDs
públicos ficam em `src/lib/site-config.ts`. A coleta no navegador dispensa chave secreta.
O Vercel Analytics continua instalado.

O contêiner já tem medição automática de páginas e histórico habilitada. A aplicação
não envia outro `page_view`, para evitar duplicação ao navegar com o Next.js.
O script é carregado nas páginas públicas; a coleta do GA4 é interrompida no painel,
login, API e escalas. A integração acompanha também:

| Evento | Ação |
| --- | --- |
| `navigation_click` | Link entre páginas públicas |
| `whatsapp_click`, `email_click`, `phone_click` | Contato |
| `map_click`, `social_click`, `outbound_click` | Mapa, redes e outros sites |
| `registration_click` | Abrir inscrição interna ou externa |
| `registration_complete` | Nova inscrição confirmada pelo servidor; não conta duplicadas |
| `calendar_click` | Adicionar evento à agenda |
| `pix_copy` | Chave copiada com sucesso |
| `button_click` | Outros botões, com região e identificador fixo, sem texto digitado |
| `assistant_open`, `assistant_question` | Abrir e usar o tira-dúvidas, sem conteúdo das mensagens |
| `scroll_depth` | 25%, 50%, 75% e 90% de rolagem por visita à página |

Os parâmetros dos eventos próprios não incluem nomes, telefones, e-mails de visitantes,
campos de formulário ou mensagens. Destinos de links são reduzidos ao domínio ou caminho
público, sem query string ou fragmento. As visualizações automáticas seguem as
configurações de medição avançada do Google, inclusive parâmetros de campanha nas URLs.

Após publicar a atualização, use **Testar instalação** na tela do Google e confira
**Relatórios → Tempo real** enquanto navega e clica no site. Para conferir o caminho
entre páginas, use **Explorar → Exploração de caminhos**. Eventos novos podem demorar
a aparecer nos relatórios consolidados. O envio depende de o navegador permitir o script.

### Visitas ao site na Visão geral

Em **Backstage → Visão geral → Todos os ministérios**, Admin e Mídia podem ver os
últimos 7, 28, 30 ou 90 dias. O painel abre nos 28 dias completos até ontem, no
horário de Brasília. **Incluir hoje** move o intervalo em um dia e inclui dados parciais.
A consulta
usa a [Google Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart)
no servidor. Quem abre o painel usa o próprio login do site.

1. No [Google Cloud](https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com),
   habilite a Google Analytics Data API no projeto e crie uma conta de serviço dedicada.
   Ela dispensa papéis de administração no projeto. Crie uma chave JSON para essa conta.
2. Na propriedade do GA4 vinculada ao site, abra **Administrador → Gerenciamento de
   acesso à propriedade** e adicione o e-mail `client_email` da conta de serviço
   como [Leitor](https://support.google.com/analytics/answer/9305587?hl=pt-BR).
   Confira se o fuso dos relatórios é `America/Sao_Paulo`.
3. Configure estas duas variáveis apenas no servidor, na Vercel e, para testes locais, em `.env.local`.

   | Variável | Valor |
   | --- | --- |
   | `GA4_PROPERTY_ID` | [ID numérico da propriedade](https://developers.google.com/analytics/devguides/reporting/data/v1/property-id), diferente dos códigos `G-…` e `GTM-…` |
   | `GA4_SERVICE_ACCOUNT_JSON` | Conteúdo JSON da chave, com `client_email` e `private_key`. Preserve os escapes `\n` da chave. Na Vercel cole o JSON diretamente. Em `.env.local` use uma linha com aspas simples externas. |

   Guarde a chave fora do repositório. Nunca use o prefixo `NEXT_PUBLIC_` nessas variáveis.
4. Reinicie o servidor local ou faça um novo deploy. Compare o mesmo intervalo nos
   relatórios do GA4 e no painel. As consultas bem-sucedidas ficam em memória por
   até 15 minutos por período e instância. A data da consulta aparece no horário de Brasília.

O painel mostra sessões, usuários ativos, visualizações e a soma dos eventos
`*_click` da tabela acima. O evento automático `click` do Google pode duplicar
cliques em links externos e fica fora da soma. Cidades são ordenadas por sessões
e páginas por visualizações. Os rankings mostram até cinco cidades identificadas e
cinco caminhos públicos, sem parâmetros de URL. Ausência de configuração, falha
na API e período sem atividade têm mensagens distintas.

Cada cartão muda o indicador do gráfico diário. A linha tracejada compara o período
imediatamente anterior, com a mesma duração. Use as setas do teclado, toque ou passe
o mouse sobre o gráfico para consultar um dia. Quando o período anterior é zero,
o cartão omite a variação percentual. Os totais de usuários vêm diretamente do GA4
para que uma pessoa que voltou em vários dias conte uma única vez no período.
Selecione uma ação na legenda do gráfico de cliques para ver sua participação no total.
O rodapé separa usuários totais, novos usuários e todos os eventos.

O mapa usa um segundo lote da Data API no mesmo intervalo, com sessões por
`countryId` e por `region` filtrada para o Brasil. Os totais de país vêm diretamente
do GA4, pois a soma por UF pode divergir. Os pontos representam regiões aproximadas.
A lista inclui os países identificados mesmo quando o mapa simplificado omite uma ilha.

Os contornos em `src/components/admin/dashboard/map-shapes.json` são caminhos SVG
projetados localmente com D3 Geo. A vista mundial usa Natural Earth I, com dados
[Natural Earth](https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/)
em 1:110 milhões e países adicionais em 1:50 milhões. A vista do Brasil usa Mercator
com a [malha das UFs do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF).
O navegador não envia dados de audiência a um serviço de mapas.

## Estrutura

```
src/
├── app/
│   ├── (site)/          # páginas públicas
│   ├── (admin)/         # painel /backstage
│   ├── login/           # Clerk <SignIn />
│   └── api/             # upload de imagens e webhook do Clerk
├── components/
├── lib/
│   ├── actions/         # Server Actions (escrita + auditoria)
│   ├── queries/         # leituras com Prisma
│   ├── schemas/         # validações Zod
│   ├── auth-and-audit.ts
│   └── panel-gate.ts    # token de acesso ao painel
└── proxy.ts             # proteção de rotas
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
```

---

<div align="center">
Feito com cuidado para a <b>Família Alicerce</b> 💛
</div>
