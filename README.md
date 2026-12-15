# Portfólio de Benjamim Tanislau José Cacuengue

Portfólio em HTML, CSS e JavaScript com API Node.js/Express, gestão protegida e registos persistentes em libSQL remoto. A página pública preserva os projectos confirmados e acrescenta um espaço de actualizações.

## O que está incluído

A biografia identifica Benjamim, 18 anos, estudante da 13.ª classe de Informática no Instituto Politécnico Privado Smart Bits (IPPS), jovem criativo que procura crescer e gosta de participar em actividades. Em `/gestao`, o administrador pode entrar, editar o perfil, carregar ou ligar imagens por URL, escrever descrições, publicar/remover entradas e descarregar um backup JSON.

A primeira conta só pode ser criada com um código secreto de configuração. Não há inscrição pública aberta. Palavras-passe são derivadas por `scrypt`; a sessão usa cookie `HttpOnly` e assinatura HMAC. Uploads aceitam JPEG, PNG ou WebP até 8 MB, se o Vercel Blob estiver ligado. URLs directos HTTPS, incluindo Drive partilhado, também são aceites.

## Utilização quotidiana

Depois de configurar os serviços e a conta inicial, abre `/gestao`, entra com e-mail e palavra-passe, preenche os dados da publicação e carrega numa imagem ou indica um URL público. Selecciona «Publicar no portfólio»; a publicação aparece em «Actualizações». O botão de backup exporta perfil e metadados para JSON. Guarda também os originais das imagens no teu Drive: o JSON contém referências, não os bytes dos ficheiros.

Não publiques informação privada nem imagens de terceiros sem autorização. Uma imagem do Drive precisa de acesso «Qualquer pessoa com o link» e de um endereço que entregue a imagem, não apenas a página de visualização. Links externos podem deixar de funcionar se o ficheiro ou as permissões mudarem.

## Serviços iniciais e variáveis secretas

Uma configuração inicial dos serviços é necessária; o uso diário depois disso não requer editar código. No Vercel, liga a base Turso/libSQL e um Vercel Blob público ao projecto e define as variáveis no painel, nunca no GitHub:

| Variável | Uso |
| --- | --- |
| `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` | ligação privada à base remota compatível com SQLite |
| `BLOB_READ_WRITE_TOKEN` | permissão privada para a API carregar imagens |
| `SESSION_SECRET` | chave aleatória com pelo menos 32 caracteres para assinar sessões |
| `ADMIN_SETUP_TOKEN` | chave aleatória com pelo menos 24 caracteres para criar uma única conta de administrador |

`.env.example` contém apenas exemplos não secretos. A API cria as tabelas idempotentemente. A configuração real ainda exige ligação/aprovisionamento dos serviços no Vercel/Turso e inserção protegida das variáveis; o endpoint de saúde identifica a ausência da base.

## Desenvolvimento local

Requer Node.js 20+ e npm.

```bash
npm install
npm run build
npm start
npm test
```

Abre `http://localhost:3000` e `http://localhost:3000/gestao`. O build sincroniza os HTML e recursos editáveis para `public/`. Sem configuração remota, a API usa `portfolio.local.db`, ignorada pelo Git. O upload Blob precisa de `BLOB_READ_WRITE_TOKEN`; uma imagem pública HTTPS pode ser usada sem isso.

## Responsividade e demonstrações

A página foi verificada em larguras de 320 px a 1920 px; no telemóvel, os filtros passam para várias linhas e elementos decorativos não devem criar rolagem horizontal. Os iframes dos projectos só começam a abrir quando os cartões se aproximam do ecrã. A capa ilustrada mantém-se enquanto não carregam; ao tocar no cartão, abre-se a demonstração original num separador.

## Deploy e backup

O Vercel detecta a entrada Express `index.js` e executa as rotas `/api/*`; os recursos da web são preparados em `public/` pelo comando de build e servidos pelo CDN. `/gestao` é reescrito para o ficheiro estático `gestao.html`. Uma função Vercel não deve persistir uma base SQLite no seu próprio filesystem: os dados de produção ficam na base remota e os objectos no serviço de armazenamento. O domínio de produção só será actualizado por push se o projecto Vercel estiver ligado ao repositório e à branch `main`; essa ligação deve ser confirmada no Dashboard Vercel.

O backup autenticado inclui perfil e metadados de publicações, não palavras-passe, tokens ou bytes das imagens. Exporta-o após alterações importantes e guarda-o junto dos originais no Drive. Restauro/importação automática não está implementado; pode ser feito republicando manualmente a partir do backup e dos originais.

## Estrutura

`api/index.js` contém API, autenticação, libSQL e upload; `index.js` é a entrada Express reconhecida pelo Vercel; `assets/js/app.js` liga o portfólio público à API; `assets/js/gestao.js` controla o painel; `assets/js/dados.js` contém conteúdo base; `preparar-publico.js` sincroniza os fontes para `public/`; `servidor-estatico.js` inicia Express local; `vercel.json` define build e URL amigável; `architecture.md` e `requirements.md` registam as decisões e critérios.

## Manutenção

Corre `npm run build`, `npm test` e `git diff --check` antes de mudanças; volta a verificar `/` e `/gestao` em mobile e desktop. Não publiques segredos. Mantenha as alterações ao esquema aditivas e faça backup antes de uma migração destrutiva. Rodar `SESSION_SECRET` termina sessões existentes, mas não altera senhas. Remover uma publicação não apaga o objecto do Blob. Confirma periodicamente as quotas do serviço e os URLs de imagens externas. Para recriar, clona o repositório, instala dependências com `npm install`, configura as variáveis no ambiente adequado, corre `npm run build`, os testes e inicia com `npm start`.
