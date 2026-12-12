# Requisitos do portfólio de Benjamin

## Escopo actual — Etapa 1

1. Criar um portfólio profissional, responsivo e em português, com HTML, CSS e JavaScript nativos.
2. Apresentar Benjamin Tanislau José Kakwenge, estudante de Informática do Ensino Médio, em especialização de programação/desenvolvimento web e técnico de helpdesk numa franquia de farmácias.
3. Descrever competências sem exagerar o nível declarado: front-end intermédio; back-end inicial; integração de bases de dados em estudo.
4. Ligar os repositórios GitHub públicos relevantes e mostrar demonstrações públicas confirmadas.
5. Disponibilizar uma secção de gestão visual para perfil, links sociais e projectos por URL, incluindo pré-visualização em iframe quando o site permite.
6. Incluir animações subtis, respeitar a preferência de movimento reduzido e manter suporte a ecrãs pequenos.
7. Identificar claramente a gestão como protótipo: não tem autenticação, sincronização nem publicação. Os rascunhos ficam no `localStorage` do navegador.
8. Não expor repositórios privados nem inventar URLs de contas sociais.

## Escopo da Etapa 2 — ainda não implementado

1. Criar uma aplicação Node.js com Express.
2. Integrar SQLite para guardar perfil, ligações, projectos e metadados.
3. Implementar autenticação segura da área de gestão; não guardar palavras-passe em texto simples nem as colocar no repositório.
4. Integrar operações de criar, editar, remover e publicar conteúdos e upload de imagem de perfil.
5. Validar URLs e evitar incorporação/obtenção de conteúdo de destinos não seguros; a pré-visualização externa pode falhar se o site bloquear iframes.
6. Ligar o código final a um repositório GitHub do utilizador e publicá-lo num ambiente que suporte Node/Express e armazenamento persistente para SQLite, ou adoptar um serviço SQLite/libSQL persistente se o destino escolhido for Vercel.
7. Confirmar com o utilizador os URLs exactos de YouTube, Instagram e Facebook antes de os apresentar como ligações funcionais.

## Critérios de aceitação da Etapa 1

- A rota `/` carrega o portfólio público e as secções de perfil, competências, projectos, percurso e contacto.
- A rota `/gestao` carrega o painel de demonstração com formulários, preview e indicação visível de que não existe segurança/autenticação nesta etapa.
- Os filtros por categoria e o menu móvel funcionam em JavaScript nativo.
- Pelo menos três páginas GitHub Pages públicas foram verificadas por API; uma antiga ligação Vercel devolveu 404 e não é apresentada como demo funcional.
- O conteúdo do perfil e dos projectos não exige dependências de compilação.
