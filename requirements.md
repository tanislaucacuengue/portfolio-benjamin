# Requisitos do portfólio de Benjamim Cacuengue

## Requisitos públicos

1. Portfólio profissional, responsivo, em português europeu, construído em HTML, CSS e JavaScript nativos, com API Node.js/Express.
2. Usar a identidade correcta: Benjamim Tanislau José Cacuengue; 18 anos; 13.ª classe do Ensino Médio, curso de Informática, no Instituto Politécnico Privado Smart Bits (IPPS); jovem criativo, procura crescer e gosta de participar em actividades.
3. Preservar a informação do seu nível em desenvolvimento front-end, aprendizagem em back-end e helpdesk, sem inventar ou aumentar competências.
4. Preservar repositórios públicos e demos previamente verificados; incluir as seis aplicações pessoais fornecidas (Nov11 Sports, DevHub, GameHub, ClimaHub, NASA Space Legacy e Multicaixa Perto), com descrições fiéis e estado de protótipo/em desenvolvimento quando aplicável; não publicar ligações sociais ainda não confirmadas.
5. Apresentar o perfil e publicações guardados remotamente em toda recarga e dispositivo, com fallback para conteúdos-base durante indisponibilidade da API.
6. Manter HTML/CSS/JS acessíveis e responsivos; respeitar `prefers-reduced-motion`.
7. Em ecrãs móveis, permitir rolagem vertical da página sem overflow horizontal; os filtros devem quebrar linha e elementos decorativos não podem alargar o documento.
8. Carregar pré-visualizações externas de projectos apenas quando os cartões se aproximarem do viewport, mantendo a ilustração de capa e o acesso ao site original.

## Gestão, autenticação e publicações

1. A rota `/gestao` contém login e a criação única da primeira conta de administrador protegida por código de configuração; não deve existir registo público aberto.
2. A palavra-passe é guardada apenas como derivação com salt; usar sessão autenticada, cookie seguro em produção, protecção de origem e limite de tentativas.
3. Administrador pode editar perfil e publicar/remover entradas com título, descrição, data, URL e texto alternativo.
4. Imagens podem ser carregadas como JPEG/PNG/WebP até 8 MB para armazenamento de objectos, ou associadas por URL HTTPS público. Os links Drive devem permitir visualização pública e servir a imagem directamente.
5. Publicações são públicas. Não carregar informação privada ou imagens de terceiros sem autorização.
6. A interface oferece uma exportação JSON autenticada dos metadados de perfil/publicações, sem credenciais. O utilizador conserva em separado os originais das imagens; o import/restauro automático e a eliminação física de objectos ainda não estão incluídos.
7. Utilização corrente não deve exigir editar código; aprovisionamento inicial dos serviços, definição de variáveis secretas e criação da primeira conta são pré-requisitos de implantação.

## Persistência e plataforma

1. O alvo de produção é a Vercel.
2. A aplicação Express exportada por `index.js` trata as rotas `/api/*` no Vercel; o build prepara HTML/CSS/JS em `public/` para o CDN e reescreve `/gestao` para o HTML estático.
3. Conteúdo relacional usa libSQL/Turso remoto compatível com SQLite; não escrever para o filesystem de funções para persistência.
4. Imagens carregadas ficam no Vercel Blob. URLs externos são apenas referências; a imagem não é copiada para o backup JSON.
5. Não guardar credenciais, senhas ou dados da base no GitHub; fornecer `.env.example` sem segredos.
6. Um push ao GitHub só automatiza o deploy se o projecto Vercel estiver ligado ao repositório/branch apropriado; verificar no painel antes de afirmar publicação.

## Critérios de aceitação técnica

- Home e `/gestao` servem-se correctamente após recarga; `/api/health` e `/api/publico` retornam JSON quando a base estiver ligada.
- A largura de rolagem do documento não excede o viewport em larguras de 320 px a 1920 px, incluindo a rota `/gestao`.
- A página pública não inicia navegações de iframes de demonstração antes de os cartões se aproximarem do viewport.
- Primeira configuração protegida cria um administrador e não permite uma segunda conta; login errado não autentica; sessão válida pode criar e remover publicações.
- Dados e referências persistem através de novo pedido e recarga, sem usar localStorage como fonte de verdade.
- Upload rejeita formatos não permitidos, assinaturas incompatíveis e ficheiros acima de 8 MB; a API não permite upload sem autenticação.
- Backup JSON requer sessão e não contém hash/salt/token.
- Validar código, diagnóstico, rotas e interacções localmente; testar integração real com base/Blob apenas depois de provisionar credenciais, sem mutações desnecessárias em dados de produção.
