# Portfólio de Benjamin Tanislau José Kakwenge

Portfólio profissional em duas etapas. Este repositório contém a **Etapa 1 — front-end**: uma experiência editorial responsiva em HTML, CSS e JavaScript, acompanhada por um painel de gestão demonstrativo.

> **Importante:** a área `/gestao` ainda não tem palavra-passe, autenticação ou base de dados. Os dados de teste são guardados apenas no `localStorage` do navegador e não são publicados nem sincronizados. Não introduzas palavras-passe ou informação sensível nesta versão.

## Conteúdo da Etapa 1

- Página pública com perfil, percurso, competências, redes e projectos.
- Cartões com pré-visualização dos sites publicados quando o domínio permite iframe; o botão abre sempre o site original.
- Filtros por front-end, exercícios e estudos.
- Protótipo de gestão em `/gestao`: edição local do perfil e das redes, inserção de projectos por URL e pré-visualização iframe.
- Animações de entrada com respeito por `prefers-reduced-motion`.
- Repositórios públicos e demos confirmadas do GitHub. Um link Vercel antigo devolve 404 e foi deixado fora da montra de demos funcionais.

## Requisitos

- Node.js 18 ou superior.
- Nenhuma dependência externa de Node/npm para a Etapa 1.
- Ligação à Internet para carregar as fontes Google e visitar previews externos. O site continua legível com fontes do sistema se as fontes remotas falharem.

## Executar localmente

```bash
npm start
```

Depois, abre `http://localhost:3000` para o portfólio e `http://localhost:3000/gestao` para o protótipo de gestão. Também é possível executar directamente:

```bash
node servidor-estatico.js
```

O servidor serve ficheiros estáticos e não implementa API nem funcionalidades de back-end. A pré-visualização do Manus inicia-o automaticamente na porta configurada pela plataforma.

## Como experimentar a área de gestão

1. Abre `/gestao`.
2. Actualiza os campos de perfil ou dos perfis sociais e guarda o rascunho local.
3. Na secção de projectos, cola um URL HTTPS público e escolhe “Pré-visualizar”.
4. Se o domínio permitir incorporação, o site aparece no quadro. Se não permitir, continua disponível a ligação para abrir o site original.
5. Adiciona o projecto. O rascunho aparecerá neste navegador e poderá ser mostrado na página pública se ambas as páginas partilharem a mesma origem.
6. Estes rascunhos não são dados de produção; usa “Limpar dados do site” nas definições do navegador para os remover.

## Como actualizar o conteúdo inicial

- Perfil, projectos e nomes de redes: `assets/js/dados.js`.
- Cartões, filtros, animações e navegação pública: `assets/js/app.js`.
- Interacções do painel local: `assets/js/gestao.js`.
- Apresentação, cores, acessibilidade e animações CSS: `assets/css/estilos.css`.
- Estrutura e conteúdo semântico: `index.html` e `gestao.html`.
- Para adicionar uma rota pública, actualizar `manus-routes.json` e `servidor-estatico.js` se a rota não for um ficheiro HTML directo.

Não acrescentes dados privados a `dados.js`, ao HTML ou aos ficheiros que serão publicados.

## Recriar do zero

1. Instala Node.js 18+ e cria uma pasta de projecto.
2. Cria `package.json` com os scripts `start` e `dev` apontados para `node servidor-estatico.js`.
3. Cria `servidor-estatico.js` com o servidor estático Node.js, mapeamento de MIME, validação de caminhos e porta `process.env.PORT || 3000`.
4. Cria `index.html` e `gestao.html` com conteúdo semântico e acessível.
5. Cria `assets/css/estilos.css` para a identidade visual, layout responsivo e animações com alternativa para movimento reduzido.
6. Cria `assets/js/dados.js`, `assets/js/app.js` e `assets/js/gestao.js` para conteúdo inicial, renderização e simulações locais.
7. Adiciona `favicon.svg` e `manus-routes.json`.
8. Executa `npm start` e verifica as rotas `/`, `/gestao` e `/manus-routes.json`.
9. Testa em ecrã pequeno e grande; confirma os links externos e os filtros de projectos.
10. Só depois de implementar a Etapa 2, configurar Express, SQLite, autenticação, GitHub e publicação de acordo com a estratégia de alojamento persistente.

## Manutenção

- Verifica regularmente se os URLs de demos e repositórios continuam públicos; a possibilidade de iframe depende do site de destino e pode mudar.
- Mantém o conteúdo profissional em português, actualiza o nível das competências com honestidade e substitui URLs sociais pendentes apenas quando forem confirmados.
- Preserva `rel="noopener noreferrer"` em ligações externas com `target="_blank"`.
- Mantém os avisos de protótipo até a autenticação e persistência da Etapa 2 serem concluídas.
- Testa teclado, contraste, `prefers-reduced-motion`, menu móvel e links após cada mudança visual.

## Etapa 2 planeada

Implementar Node.js + Express + SQLite, autenticação segura, CRUD de perfil e projectos, upload de imagem e ligação persistente ao GitHub. A publicação final deve suportar armazenamento persistente: um ficheiro SQLite local não é persistente num ambiente Vercel serverless comum. As opções são um host Node com volume persistente ou uma base SQLite/libSQL remota compatível. A versão actual ainda não foi ligada ao GitHub do utilizador nem publicada em produção.
