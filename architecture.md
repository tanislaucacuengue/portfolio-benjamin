# Arquitectura do portfólio

## Identidade e direcção visual

- **Direcção:** editorial tecnológico em marfim e verde-lima, com movimento discreto e acessibilidade.
- **Princípios:** clareza antes de decoração; honestidade sobre o nível de experiência; leitura confortável; animação respeitadora de movimento reduzido.
- **Paleta:** papel marfim, carvão e verde-lima `#BDF36A`.
- **Layout:** composição editorial assimétrica, títulos grandes, alinhamentos laterais e secções em faixas.
- **Motivos:** monograma `b.`, números monoespaçados e painel de código estilizado.
- **Tipografia:** Manrope para texto e títulos; DM Mono para rótulos técnicos.
- **Voz:** directa, confiante e próxima; descreve o percurso sem exagerar competências.
- **Identidade pública:** Benjamim Tanislau José Cacuengue.

## Stack

- Frontend nativo: HTML, CSS e JavaScript, sem framework de UI.
- Backend: Node.js 20+ e Express 5; a entrada raíz `index.js` exporta a aplicação e serve as rotas `/api/*` na função Express do Vercel. O servidor local usa a mesma aplicação.
- Dados: libSQL remoto, compatível com a família SQLite, via `@libsql/client`; usa `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN`. Em desenvolvimento sem configuração externa, o cliente usa `portfolio.local.db`, ignorada pelo Git.
- Ficheiros: Vercel Blob público para uploads iniciados por administrador; também é possível associar URLs HTTPS públicos externos, como links de imagem do Drive se servirem o próprio ficheiro.
- Deploy: Vercel com `vercel.json`; GitHub guarda o código, não os segredos ou o conteúdo publicado.
- Estáticos: HTML/CSS/JS fonte na raiz e em `assets/`; `preparar-publico.js` sincroniza os recursos para `public/`, servida pelo CDN Vercel. `/gestao` reescreve para o HTML estático.

## Autenticação e segurança

- Conta inicial de administrador é criada uma única vez e só com `ADMIN_SETUP_TOKEN`; não existe registo público aberto. Depois da primeira conta, a API recusa novo registo.
- A senha é derivada com `crypto.scrypt`, com salt aleatório; nunca é guardada em texto simples.
- Sessão assinada por HMAC-SHA256, guardada em cookie `HttpOnly`, `SameSite=Strict`, `Secure` em produção e com validade de sete dias.
- As alterações verificam sessão e origem; queries SQL são parametrizadas; login tem limite de tentativas persistido.
- Upload admite JPEG, PNG e WebP, até 8 MiB, valida MIME e assinatura básica. Só administrador autenticado pode enviar ficheiros; imagem destinada à montra usa URL pública.
- Conteúdo e URLs externos são públicos; os links externos devem ser HTTPS. Não se faz fetch no servidor, reduzindo superfície de SSRF.
- Credenciais existem apenas em variáveis de ambiente protegidas, nunca no frontend ou no Git.

## Persistência, imagens e recuperação

- Tabelas `administradores`, `publicacoes`, `configuracoes` e `tentativas_login` são criadas de forma idempotente na primeira utilização.
- Perfil e publicações ficam na base remota, para sobreviver a deploy, cold starts e reinício de função.
- Os bytes das imagens vivem no Blob (ou fora do sistema, se o utilizador escolher um URL público); a base guarda URLs/metadados.
- Backup JSON autenticado exporta perfil e metadados das publicações, nunca credenciais nem bytes de imagens. Originais devem também ser conservados no Drive. O restauro é manual; importação e eliminação de blobs não fazem parte desta entrega.
- Quotas gratuitas são condicionais e podem mudar. Ao atingir limites de armazenamento/transferência, o provider pode recusar operação; monitorizar uso.

## Rotas principais

- `GET /api/health` — disponibilidade da API/base.
- `GET /api/auth/estado` — estado de primeiro acesso e sessão, sem conteúdo secreto.
- `POST /api/auth/configurar`, `/entrar`, `/sair` — primeiro registo fechado, login e logout.
- `GET /api/publico` — perfil e publicações públicas.
- `GET /api/admin/eu`, `PUT /api/admin/perfil` — identidade e perfil autenticados.
- `POST /api/admin/imagem` — upload autorizado ao Vercel Blob.
- `POST /api/admin/publicacoes`, `DELETE /api/admin/publicacoes/:id` — CRUD inicial de publicações.
- `GET /api/admin/backup` — download de backup JSON autenticado.
- `/gestao` — interface visual de acesso e gestão.

## Evolução visual e conteúdo

A página pública apresenta os projectos e demonstrações definidos em `assets/js/dados.js`, incluindo seis aplicações web indicadas pelo autor; estados como «em curso» e «protótipo» ficam identificados nos cartões. As grelhas usam colunas com mínimo zero onde o conteúdo pode encolher; em ecrãs até 1200 px, a órbita decorativa é recortada dentro do visual do hero; em mobile, os filtros quebram linha. Assim, a decoração e controlos não aumentam a largura de rolagem do documento. A secção Actualizações continua abastecida por `/api/publico`. A interface de gestão separa login e primeiro registo, apresenta erros legíveis, permite editar perfil, pré-visualizar imagem, publicar/despublicar conteúdo e descarregar uma cópia de dados.

Os iframes externos recebem o URL em `data-src` e só recebem `src` quando um `IntersectionObserver` detecta que o cartão está próximo do viewport. A capa ilustrada permanece visível antes disso; a ligação do cartão continua a abrir o site original. `loading="lazy"` continua activo como optimização adicional do browser.

## Deploy e limitações conhecidas

- Um SQLite local no filesystem de função Vercel não é durável; por isso, o target de produção é libSQL remoto e armazenamento de objectos remoto.
- É necessário ligar o repositório ao projecto Vercel, criar/provisionar base e Blob, definir variáveis e concluir a activação da primeira conta antes de a gestão funcionar em produção.
- Não foi possível confirmar no painel Vercel, nesta sessão, se o deploy automático de GitHub está ligado. Um push a `main` só actualiza o domínio se esse vínculo/branch estiver correctamente configurado.
- Links Drive precisam de partilha pública e de um URL que devolva a imagem directamente; a integração OAuth/Drive não é usada.
- O backup JSON não contém o ficheiro da imagem; guardar os originais em separado.

## Organização

```text
.
├── api/index.js
├── index.js
├── preparar-publico.js
├── public/                    # saída estática servida pelo CDN
├── assets/css/estilos.css
├── assets/js/app.js
├── assets/js/dados.js
├── assets/js/gestao.js
├── portfolio.local.db         # base local dev; excluída do Git
├── gestao.html
├── index.html
├── servidor-estatico.js
├── vercel.json
├── .env.example
├── README.md
├── architecture.md
└── requirements.md
```

## Referências técnicas

- Vercel, [Express on Vercel](https://vercel.com/docs/frameworks/backend/express): entrada Express e ficheiros estáticos na pasta `public/`.
- Vercel, [Rewrites](https://vercel.com/docs/routing/rewrites): reescrita interna da URL amigável `/gestao`.
