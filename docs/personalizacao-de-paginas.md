# Personalização da página inicial e do Quem somos

O painel **Aparência** mantém as configurações anteriores e passa a ter três abas: Identidade visual, Página inicial e Quem somos. **Aplicar no site** continua salvando as alterações pela mesma Server Action, com autorização de mídia/admin, validação no servidor, auditoria na transação e revalidação do layout público. Restaurar padrão continua restaurando somente a cor.

## Funcionalidades

- Home: Clássico, Foto única, Carrossel de banners, Vídeo de fundo e Imagem e texto dividido. O componente `Hero.tsx` original permanece intacto.
- Foto e banners: imagem desktop/mobile, descrição acessível, conteúdo e botões opcionais, escurecimento e alinhamento. Sem conteúdo sobreposto, a imagem funciona como uma arte completa.
- Carrossel: até 12 slides, reordenação por botões, setas, indicadores, reprodução automática opcional e intervalo de 3 a 30 segundos. Pausa com foco/hover, controle manual e respeito a movimento reduzido; no celular a navegação é manual.
- Vídeo de fundo: autoplay mudo e loop no desktop, controle de pausa e fallback obrigatório. Celulares, movimento reduzido e falhas de reprodução usam a imagem de fallback. O arquivo não é montado/baixado em modo estático.
- Quem somos: Institucional, Nossa família, Editorial, Nossa trajetória e Nossa liderança. A equipe pode editar títulos, textos e fotografias, configurar líderes e mensagem pastoral, adicionar versículo, vídeo, galeria própria da página e acontecimentos da linha do tempo.
- Todos os modelos do Quem somos aceitam as mesmas seções predefinidas, na ordem configurada, com opção de ocultar sem excluir. A galeria da página não modifica os álbuns existentes.
- A troca de modelos preserva as configurações de cada modelo da home e todos os conteúdos do Quem somos. Os textos institucionais iniciais são os que já existiam no código; novos nomes, datas e acontecimentos começam vazios.
- Prévia desktop (1280 px) e mobile (390 px), com ampliação e viewport própria. Usa os componentes públicos e os breakpoints reais. A prévia mostra o topo e o bloco Quem somos da home, ou a página Quem somos completa; as outras áreas da home não são reproduzidas.
- Cada modelo tem miniatura com fotografias locais e um botão **Ver exemplo**. A prévia pode alternar entre um exemplo preenchido e **Seu conteúdo**. Nos modelos ainda vazios, o exemplo aparece automaticamente; ao iniciar o conteúdo, a prévia acompanha a edição. Exemplos ficam identificados como ilustrativos, com nomes e anos como campos de referência. Não alteram o modelo selecionado nem os campos do formulário e nunca são enviados para publicação.
- A demonstração de vídeo usa `public/appearance-examples/community.webm`, um clipe local de aproximadamente seis segundos, 1280×720, sem áudio e com cerca de 550 KB. É uma simulação de movimento e transição feita com as fotos existentes `ministerios/louvor.jpg` e `ministerios/casais.jpg`, sem download ou serviço adicional. Pode ser recriado com `node scripts/create-appearance-example-video.mjs`, usando o Playwright já instalado.
- A ampliação abre um modal nativo no `body`, fora dos ancestrais transformados do painel. No desktop, o iframe ocupa a largura e a altura disponíveis; no mobile, mantém 390 px de viewport e fica centralizado, com redução proporcional quando necessário. A página de fundo fica inativa e com rolagem bloqueada. Escape e o botão de fechar restauram o foco; somente um iframe permanece ativo.
- A foto do pastor Telmo foi retirada dos exemplos e dos padrões. As imagens padrão agora são `ministerios/louvor.jpg` no topo e `ministerios/casais.jpg` no bloco Quem somos da home. Fotos já escolhidas pela equipe permanecem cadastradas; a consulta às configurações do Neon não encontrou referências ao Telmo.

## Arquivos

Modificados:

- `prisma/schema.prisma`: duas configurações JSON opcionais em `SiteSettings`.
- `src/lib/actions/site-settings.ts`: validação e persistência das novas configurações; campos ausentes preservam dados de formulários antigos.
- `src/components/admin/AparenciaForm.tsx` e `src/app/(admin)/backstage/aparencia/page.tsx`: abas, integração dos editores e prévia com dados reais do próximo culto.
- `src/app/(site)/page.tsx` e `src/app/(site)/quem-somos/page.tsx`: leitura no servidor e escolha da apresentação.
- `package.json`: comando `test:appearance`.
- `src/lib/site-config.ts` e `src/components/site/AboutBlock.tsx`: novas fotografias padrão e enquadramento centralizado.

Criados:

- `prisma/migrations/20261211090000_page_appearance/migration.sql`.
- `src/lib/schemas/page-appearance.ts`, `src/lib/page-appearance.ts` e `src/lib/appearance-upload.ts`: contratos Zod, padrões, modelos, reordenação e limites de vídeo.
- `src/components/admin/appearance/`: `ModelPicker`, `EditorFields`, `HomeEditor`, `AboutEditor`, `AboutSectionFields`, `PagePreview`, `PreviewDialog`, `PreviewViewport`.
- `src/components/site/appearance/`: `HomePresentation`, `ResponsivePhoto`, `HeroContent`, `BannerCarousel`, `BackgroundVideo`, `useMotionPreference`, `AboutPresentation`, `AboutSections`.
- `src/app/api/blob/appearance-video/route.ts`: autorização de upload de vídeo no Vercel Blob existente.
- `src/lib/page-appearance.test.ts` e `src/lib/actions/site-settings.test.ts`.
- `src/components/admin/appearance/preview-examples.ts` e `preview-examples.test.ts`: composições de exemplo, identificação de modelos vazios e testes da separação dos dados de edição.
- `public/appearance-examples/community.webm` e `scripts/create-appearance-example-video.mjs`: clipe demonstrativo local e seu gerador.
- `test/appearance-migration.mjs` e `test/appearance-browser/`: teste PostgreSQL isolado e testes de interação com Playwright, com fixtures e substitutos para integração do Next.

## Banco e implantação

A migração acrescenta `home_appearance` e `about_appearance`, ambas JSONB nullable, com constraints para aceitar apenas objetos. Não altera linhas existentes, tabelas de conteúdo, políticas, papéis ou credenciais. SQL NULL seleciona os modelos originais; o código também usa fallback para configurações inválidas ou versões desconhecidas.

A migração precisa ser aplicada ao banco de destino **antes de executar a versão nova**. O client Prisma passa a consultar as novas colunas; o banco anterior retorna P2022 se elas não existirem. Depois de conferir as migrações pendentes e o ambiente de destino, o comando padrão é:

```powershell
pnpm.cmd exec prisma migrate deploy
pnpm.cmd build
```

A migração `20261211090000_page_appearance` foi aplicada ao Neon configurado em 11/12/2026 usando `prisma migrate deploy`. Era a única migração pendente; a consulta posterior confirmou que o schema está atualizado. A execução do CLI exigiu acesso de rede fora do sandbox, que antes retornava `Schema engine error`. As rotas locais `/`, `/quem-somos` e `/agenda` voltaram a responder HTTP 200 com seus títulos e conteúdos esperados. A migração e todo o histórico também foram executados com sucesso em PostgreSQL isolado (PGlite, disponível no CLI do Prisma).

## Armazenamento e limites

Imagens reutilizam `ImageDrop` e `/api/blob/upload`, sem mudança: JPEG, PNG/WebP, até 5 MB. Vídeos usam o mesmo Vercel Blob e as mesmas verificações de mídia/admin em uma rota específica, limitada a MP4/WebM de até 20 MB. Nenhum novo serviço ou variável de ambiente é necessário. Os arquivos consomem a cota do Blob existente; remover uma referência ou trocar de modelo não apaga o arquivo do storage.

Vídeos são arquivos enviados pela equipe, sem integração de streaming ou URLs de YouTube. Para apresentação institucional com fala, o próprio vídeo deve conter legendas; não há editor de legendas nesta entrega.

## Validação

```powershell
pnpm.cmd test
pnpm.cmd exec tsc --noEmit
pnpm.cmd run test:appearance
```

- 295 testes unitários passaram, incluindo contratos, retrocompatibilidade, autorização, gravação, auditoria, revalidação, exemplos dos dez modelos e ausência da foto removida nos padrões/exemplos.
- TypeScript e compilação Next de produção (`pnpm.cmd exec next build --experimental-build-mode compile`) passaram. O build completo tentou pré-renderizar antes de a migração estar aplicada e encontrou P2022; ele não foi repetido enquanto o servidor de desenvolvimento estava em uso. Após aplicar a migração, a renderização das rotas locais `/`, `/quem-somos` e `/agenda` foi validada com HTTP 200.
- PostgreSQL isolado: histórico completo de migrações, preservação de todos os campos existentes, defaults NULL, gravação JSONB e recusa de arrays/escalares pelas constraints.
- Navegador: abas por teclado, os dez modelos, conteúdo preservado, viewport mobile real, vídeo mudo/loop/pausa/fallback/movimento reduzido, reordenação dos banners, autoplay/intervalo/pausa/movimento reduzido/navegação, ocultação de seções, linha do tempo, envio e ausência de overflow em 390/768/1500 px.
- Ampliação testada com ancestral transformado: modal no top layer, preenchimento integral da área em 1920×1080 e 1280×900, mobile centralizado, encaixe em 390×844, ausência de overflow horizontal, fechamento por Escape, restauração de foco/rolagem e reabertura pelo botão.
- O teste de navegador substitui a Server Action por uma captura local do envio e o otimizador HTTP de imagens por imagens comuns. A action real é coberta pelos testes unitários; uploads reais, Clerk e persistência no Neon não foram exercitados por esses testes. O vídeo demonstrativo local é decodificado e reproduzido de verdade na prévia; o cenário do vídeo cadastrado verifica atributos, montagem e controles sem baixar o arquivo da fixture. Também são validados o exemplo automático, a alternância entre exemplo e conteúdo real e a ausência de dados demonstrativos no envio, inclusive ao aplicar enquanto o exemplo está aberto.
- Lint dos arquivos desta entrega passou. O lint geral ainda tem quatro erros preexistentes de `react-hooks/set-state-in-effect`: `AlbumDialog`, `FaqDialog`, `MinistryDialog` e `SaveSuccessDialog`, além de três warnings fora do escopo.

Autenticação, permissões, auditoria, formulários, inscrições, eventos, avisos, álbuns, ministérios, lives, escalas, voluntários, navegação pública, rodapé e infraestrutura de banco/storage mantêm suas implementações. A action de Aparência continua usando os serviços existentes, sem refatorá-los.
