# WebYugi Frontend

Single Page Application (SPA) do WebYugi para cadastro e login, consulta do catálogo, favoritos, gerenciamento de perfil e montagem de decks. A interface consome a API ASP.NET Core mantida no repositório [WebYugi](https://github.com/Luca-vx/WebYugi).

> A aplicação não possui duelos online ou motor de partidas. A recuperação de senha existe na API, mas a tela frontend correspondente ainda não está implementada.

## Funcionalidades implementadas

- Landing page pública e páginas de login/cadastro.
- Área autenticada com dashboard, catálogo, conta e montador de decks.
- Autenticação baseada em cookie HTTP-only da API; a interface valida sessão via `/users/me`.
- Busca e filtros do catálogo, detalhes da carta e alternância de favoritos.
- Exibição de decks do usuário, criação/renomeação/exclusão, inclusão/remoção/ajuste de cartas e organização por seção.
- Atualização de nome/e-mail e troca de senha usando senha atual.
- Painel administrativo integrado, com proteção de rotas, gestão de usuários e CRUD do catálogo de cartas.
- Estados de carregamento, erros, layout responsivo e recursos de acessibilidade.

O painel só é exibido para usuários que `/users/me` identifica como administradores. A API não oferece promoção/revogação de administradores, ativação de contas nem exclusão administrativa de usuários; essas ações não são simuladas na interface. A recuperação de senha existe na API, mas a tela frontend correspondente ainda não está implementada.

## Tecnologias

- React 19 para interface e composição de componentes.
- TypeScript 5.9 com checagem estrita.
- React Router 7 para rotas do cliente.
- Vite 7 para servidor de desenvolvimento, proxy local e build.
- CSS próprio com tokens e componentes visuais em `src/styles` e `src/styles.css`.
- `fetch` encapsulado em `src/lib/api/client.ts`; sem biblioteca HTTP externa.

## Estrutura do código

```text
src/
  app/App.tsx                  rotas e composição
  components/                  botão, marca e ícones compartilhados
  features/
    auth/                      login, cadastro e layout de autenticação
    dashboard/                 início, catálogo, perfil e componentes associados
    admin/                     painel, guardas, gestão de usuários e cartas
    decks/                     editor de decks
    landing/                   página pública
  lib/api/                     cliente HTTP e wrappers de endpoints
  types/api.ts                 contratos de dados TypeScript
  main.tsx                     montagem inicial do React
  styles.css                   estilos globais
  styles/design-system.css     tokens e estilos base
public/images/                 marca e imagens usadas na landing page
vite.config.ts                 proxy local para API e uploads
tests/                         testes de acesso, navegação e contratos da API
vitest.config.ts               configuração dos testes de frontend
```

## Instalação e execução pela primeira vez

### Pré-requisitos

- Node.js 20.19+ ou 22.12+ recomendado para Vite 7.
- npm incluído com Node.js.
- API WebYugi em execução e PostgreSQL configurado. Consulte o README do repositório backend para migrations, conexão e SMTP.

### Clonar

O frontend é mantido em repositório Git separado do backend:

```bash
git clone https://github.com/Luca-vx/WebYugi---front.git WebYugi_front
cd WebYugi_front
```

Em outro diretório, clone e inicie o backend conforme seu README. Por padrão, o proxy frontend espera a API em `https://localhost:7146`.

### Instalar dependências e iniciar

Na raiz do repositório frontend:

```bash
npm ci
npm run dev
```

Abra `http://localhost:5173`. O servidor exige a porta 5173 disponível (`strictPort: true`). A interface requer que a API esteja acessível pelo proxy; catálogo e demais dados vêm do backend, não de dados locais incluídos no frontend.

O frontend usa o cookie HttpOnly de sessão retornado pela API e inclui credenciais em suas chamadas. A configuração de desenvolvimento mantém chamadas `/api` na origem do Vite e encaminha para a API.

## Configuração da API

Não existe `.env.example` e a interface não guarda credenciais ou tokens em arquivo. O Vite carrega `WEBYUGI_API_TARGET` do ambiente ou de `.env.local` na raiz do frontend.

Valor padrão definido em `vite.config.ts`:

```text
WEBYUGI_API_TARGET=https://localhost:7146
```

Exemplo de `.env.local` para outro endereço:

```dotenv
WEBYUGI_API_TARGET=https://localhost:7146
```

O proxy encaminha `/api/*` removendo o prefixo `/api` antes de enviar a requisição e encaminha `/uploads/*` ao mesmo host. O proxy está configurado para servidor de desenvolvimento e preview e aceita certificados de desenvolvimento locais.

Se estiver usando o perfil HTTP do backend, ajuste `WEBYUGI_API_TARGET=http://localhost:5292`. Certifique-se de reiniciar Vite depois de alterar a variável.

## Páginas e rotas

| Rota | Acesso | Descrição |
|---|---|---|
| `/` | Público | Apresentação do WebYugi |
| `/login` | Público | Login com e-mail ou nome de usuário |
| `/cadastro` | Público | Criação de conta; após sucesso, tenta autenticar a nova conta |
| `/dashboard` | Sessão necessária | Página inicial com decks e favoritos |
| `/decks` | Sessão necessária | Montador e gerenciamento de decks |
| `/catalogo` | Sessão necessária | Busca, filtros, detalhes e favoritos |
| `/conta` | Sessão necessária | Atualização de perfil e senha |
| `/admin` | Administrador | Atalhos para gestão de usuários e catálogo |
| `/admin/users` | Administrador | Pesquisa, consulta e edição de nome/e-mail |
| `/admin/cards` | Administrador | Listagem, filtros, cadastro, edição, imagem e remoção de cartas |

Visitantes nas páginas autenticadas são redirecionados a `/login` quando a API responde `401`. Demais erros de conexão são exibidos na interface.

## Integração com API

As chamadas tipadas estão em `src/lib/api/endpoints.ts`; o cliente central em `src/lib/api/client.ts` usa prefixo `/api`, `credentials: include`, JSON e tratamento de erros.

| Grupo | Chamadas utilizadas |
|---|---|
| Autenticação/conta | `POST /users`, `POST /users/login`, `GET /users/me`, `PUT /users/me`, `POST /users/logout` |
| Cartas | `GET /cards` com filtros |
| Administração de usuários | `GET /api/admin/users?search=...`, `GET /api/admin/users/{id}`, `PUT /api/admin/users/{id}` |
| Administração de cartas | `GET /cards`, `GET /cards/{id}`, `POST /cards`, `PUT /cards/{id}`, `DELETE /cards/{id}`; upload de imagem via `multipart/form-data` |
| Favoritos | `GET /favorites`, `POST /favorites/{cardId}`, `DELETE /favorites/{cardId}` |
| Decks | `GET /decks`, `POST /decks`, `PUT /decks/{id}`, `DELETE /decks/{id}`, `PATCH /decks/{deckId}/cards/{cardId}`, `PUT /decks/{deckId}/cards/{cardId}`, `DELETE /decks/{deckId}/cards/{cardId}` |

O menu e a guarda de rotas usam `IsAdmin` retornado pela API; o cookie continua sendo enviado pelo cliente HTTP. A guarda confirma `/users/me` antes de exibir conteúdo e redireciona usuários comuns. A API verifica novamente a autorização em cada operação. O formulário de usuário altera somente nome e e-mail, conforme o DTO do backend; a imagem das cartas usa upload multipart e respeita os tipos e limites aceitos pela API.

As listas de usuários e cartas usam paginação visual no cliente porque os endpoints atuais não oferecem paginação no servidor; a busca de usuários e os filtros de cartas aproveitam os parâmetros já existentes.

## Deploy no Vercel

O projeto pode ser publicado como SPA estática no Vercel. Na configuração do projeto, selecione `front` como Root Directory se o repositório conectado incluir também o backend. Use `npm run build` como Build Command e `dist` como Output Directory; o Vercel normalmente detecta esses valores para Vite.

Cadastre a variável `WEBYUGI_API_URL` no projeto Vercel para os ambientes Production e Preview. O valor deve ser somente a origem HTTPS pública da API Render, por exemplo `https://seu-servico.onrender.com`, sem caminho, query ou barra final. A configuração em `vercel.ts` cria rewrites para `/api/*` e `/uploads/*`, encaminhando-os ao backend, e deixa as demais rotas para o fallback SPA. A variável é usada na configuração do deploy e não é embutida no JavaScript do navegador.

As chamadas da interface continuam na origem Vercel, inclusive o cookie HttpOnly, então o navegador não precisa fazer chamadas cross-origin diretamente ao Render. O backend não requer CORS para essa topologia. Imagens carregadas por usuários continuam dependendo de armazenamento persistente no backend; o proxy apenas encaminha as requisições.

## Build e preview

Build de produção (inclui checagem TypeScript):

```bash
npm run build
```

Testes automatizados de rotas, menu e contratos administrativos:

```bash
npm test
```

Serve o build localmente para revisão:

```bash
npm run preview
```

O preview usa a porta `4173` e também tem proxy configurado para desenvolvimento local. No deploy de produção no Vercel, o encaminhamento de `/api` e `/uploads` é feito pelos rewrites definidos em `vercel.ts`.

## Solução de problemas

- **Erro de conexão com API:** confirme que o backend está iniciado e que `WEBYUGI_API_TARGET` aponta para o endereço/porta corretos.
- **Erro de certificado no ambiente local:** confie o certificado HTTPS de desenvolvimento do ASP.NET ou aponte o proxy para o perfil HTTP local.
- **Porta 5173 ocupada:** libere a porta; Vite está configurado com porta estrita e não muda automaticamente.
- **Sessão não persiste:** use o proxy local e mantenha as chamadas pela origem do Vite; o navegador precisa aceitar o cookie enviado pela API.
- **Catálogo vazio:** o frontend não inclui seed; as cartas devem existir no banco atendido pela API.
- **Página não encontrada em hospedagem:** configure fallback de SPA para servir `index.html` nas rotas do cliente.
- **Recuperação de senha:** a API possui endpoints, mas a interface frontend ainda não oferece esse fluxo.

## Verificação

```bash
npm ci
npm run build
```

O build executa `tsc -b` e gera os arquivos em `dist/`. Isso verifica compilação e tipos; a interação completa precisa de backend e banco disponíveis. Não há suite de testes automatizados configurada neste repositório.
