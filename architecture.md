# Arquitectura do portfólio

## Identidade e direcção visual

Foram consideradas três direcções visuais, com pesos de exploração baixos para favorecer uma escolha deliberada em vez de um estilo genérico:

- **Editorial tecnológico em marfim e verde-lima** — 0,08.
- **Terminal nocturno com azul eléctrico** — 0,07.
- **Minimalismo de portfólio em tons quentes e terracota** — 0,06.

**Escolha:** editorial tecnológico em marfim e verde-lima. A direcção é intencionalmente profissional, próxima e autoral: o visitante deve perceber rapidamente quem é Benjamin, o que está a aprender e que projectos pode explorar.

- **Movimento de design:** editorial digital contemporâneo, com referência a publicações de tecnologia independentes.
- **Princípios:** clareza antes de decoração; honestidade sobre o nível de experiência; hierarquia tipográfica expressiva; animação discreta e acessível.
- **Paleta:** fundo marfim para leitura confortável; carvão para contraste; verde-lima como assinatura e acento de energia; cinza mineral para informação secundária.
- **Paradigma de layout:** composição editorial assimétrica, títulos grandes, alinhamentos laterais e secções em faixas; não centralizar todo o conteúdo num único conjunto de cartões.
- **Elementos distintivos:** marca `b.`; pequenos números de secção em monoespaçada; painel de código estilizado no destaque inicial.
- **Interacção:** navegação curta, ligações explícitas, filtros simples de projectos e cartões com demonstração ao vivo quando disponível.
- **Animação:** revelação progressiva com IntersectionObserver, pequenos deslocamentos e cursor de código; reduzir movimento quando `prefers-reduced-motion` o solicitar.
- **Tipografia:** Manrope para texto e títulos; DM Mono para rótulos técnicos, números e fragmentos de código; alternativas do sistema quando as fontes remotas falharem.
- **Essência:** portfólio de um estudante e técnico de suporte que aprende construindo e liga problemas reais a soluções web. Personalidade: curioso, prático, transparente.
- **Voz:** directa, confiante sem exagerar o nível de experiência. Exemplos: “Transformo curiosidade em código útil.” e “Uma base que cresce.”
- **Marca:** wordmark `b.` construído como monograma compacto, acompanhado do nome e da indicação “Portfólio digital”.
- **Cor de assinatura:** verde-lima `#BDF36A`.

## Etapa 1 — front-end

- HTML sem framework, CSS responsivo e JavaScript nativo.
- Servidor Node.js mínimo apenas para servir ficheiros estáticos na pré-visualização; não há API de aplicação, autenticação ou operações de escrita no servidor.
- `index.html` contém o portfólio público; `gestao.html` contém o protótipo visual do painel.
- `assets/js/dados.js` guarda o conteúdo inicial, `app.js` apresenta e filtra a montra, e `gestao.js` implementa a simulação local.
- O painel permite testar a inserção de URLs HTTPS. Quando a origem permite, o site aparece num iframe isolado. Caso a origem proíba iframes, o visitante ainda poderá abrir a página original através da ligação.
- Dados de teste do painel usam `localStorage`; não são autenticados, sincronizados entre dispositivos, publicados nem armazenados no servidor.
- Os repositórios públicos e GitHub Pages foram consultados via GitHub CLI autenticado. Repositórios privados não são apresentados.

## Etapa 2 — alvo funcional, por implementar

- Back-end em Node.js + Express, com API para perfil, redes, projectos e publicação/gestão de conteúdos.
- SQLite como armazenamento relacional, com migrações, validação no servidor e cópias de segurança. A autenticação deve usar palavras-passe com hash forte, sessões seguras e protecção contra tentativas repetidas; nenhum segredo deve ficar no HTML ou no Git.
- Integração do painel com o banco de dados, upload de imagem, CRUD de projectos e extracção de metadados/miniaturas com validação rigorosa de URL.
- Para a publicação, a plataforma final precisa suportar um processo Node.js e armazenamento persistente. Um contêiner Vercel comum não é destino seguro para um ficheiro SQLite local persistente; antes da etapa final será necessário optar por um host Node com volume persistente ou por SQLite/libSQL gerido e compatível. GitHub Pages, isoladamente, só serve ficheiros estáticos.
- Ligar o projecto final ao repositório GitHub do Benjamin e publicar apenas depois de validar a estratégia de persistência e o painel protegido.

## Estrutura

```text
.
├── assets/
│   ├── css/estilos.css
│   └── js/
│       ├── app.js
│       ├── dados.js
│       └── gestao.js
├── favicon.svg
├── gestao.html
├── index.html
├── manus-routes.json
├── package.json
└── servidor-estatico.js
```
