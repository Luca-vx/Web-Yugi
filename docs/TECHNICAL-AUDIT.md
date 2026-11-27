# Auditoria técnica do WebYugi

**Escopo e referência:** leitura do estado de trabalho dos repositórios `WebYugi-back` e `WebYugi_front` em 16/11/2026. A implementação no código é a referência para esta auditoria. Ambos já apresentavam alterações locais em relação ao Git quando foram inspecionados; não atribuo essas alterações a esta auditoria nem a uma conversa específica. As conclusões se referem aos arquivos presentes no disco, não a uma comparação entre versões. Não foram executados testes ou alterações nos repositórios de aplicação durante este levantamento.

## 1. Visão geral

O WebYugi é uma aplicação web para consulta de cartas e organização de decks pessoais de Yu-Gi-Oh!. A solução é composta por uma API ASP.NET Core e uma SPA React independente. O backend mantém usuários, cartas, decks, favoritos e tokens de redefinição de senha em PostgreSQL. As imagens enviadas ao catálogo são gravadas no disco local do backend. O sistema não implementa duelos ou partidas.

O frontend apresenta página pública, cadastro, login, área inicial autenticada, catálogo com filtros e favoritos, visualização de detalhes, montagem de decks e edição de perfil. A API oferece também upload/edição/exclusão de cartas e recuperação de senha, capacidades sem fluxo correspondente completo na interface atual.

## 2. Repositórios e estrutura

### Backend (`WebYugi-back`)

```text
WebYugi/
  Controllers/      Users, Cards, Decks e Favorites; rotas, autorização e orquestração
  DTOs/             contratos de entrada e saída da API
  Infrastructure/   AppDbContext e configuração de entidades
  Migrations/       evolução versionada do schema PostgreSQL
  Model/            entidades e enums do domínio
  Services/         armazenamento de imagens, e-mail e migração de hashes legados
  uploads/cartas/   diretório de arquivos enviados (persistência local)
  Program.cs        DI, EF, autenticação, rate limit, middleware e hospedagem
```

Não há camada Repository separada: controllers consultam e persistem via `AppDbContext`. As regras de domínio aparecem principalmente nos controllers e em políticas/serviços pequenos. `WebYugi.http` contém requisições de apoio; `appsettings.example.json` documenta configuração sem credenciais reais. A configuração local de desenvolvimento não deve ser copiada para documentação pública.

### Frontend (`WebYugi_front`)

```text
src/
  app/               rotas da SPA
  components/        marca, botões e ícones compartilhados
  features/auth/     login, cadastro e layout de autenticação
  features/landing/  página pública
  features/dashboard/ páginas autenticadas, shell e componentes do catálogo
  features/decks/    construtor de decks
  lib/api/           cliente HTTP e funções por recurso
  types/             tipos dos contratos da API
  styles.css e styles/design-system.css
public/images/       identidade visual e imagens estáticas
```

O ponto de entrada é `src/main.tsx`; `App.tsx` configura `BrowserRouter`. Não há biblioteca global de estado: páginas mantêm estado local com hooks React. O Vite usa proxy `/api` para desenvolvimento, conforme configuração em `vite.config.ts`.

### Documentação

Os READMEs dos dois repositórios de aplicação contêm instruções operacionais e descrição de rotas/integração. Esta pasta mantém o estudo AI-First e o registro de prompts; este documento acrescenta a auditoria técnica consolidada.

## 3. Tecnologias e execução

| Parte | Tecnologias identificadas | Uso |
|---|---|---|
| API | C#, ASP.NET Core, .NET 10 | API REST, controllers, DI, autenticação e middleware |
| Persistência | EF Core 10, Npgsql, PostgreSQL | Mapeamento relacional e migrations |
| Segurança/serviços | PasswordHasher do ASP.NET Core Identity, cookies, rate limiting; SkiaSharp | Hash de senhas, sessão, limitação de tentativas e validação/decodificação de imagens |
| API docs | Swashbuckle | Swagger disponível somente em Development |
| Interface | TypeScript, React 19, React Router 7 | SPA, páginas e navegação |
| Desenvolvimento frontend | Vite 7, TypeScript 5.9, npm | Servidor de desenvolvimento e build |

O projeto frontend não lista uma biblioteca visual de terceiros. A interface usa CSS próprio. Os comandos e configurações de banco, portas e migrations estão no [README do backend](../../WebYugi-back/README.md); a execução do frontend está no [README do frontend](../../WebYugi_front/README.md). A API não aplica migrations nem popula cartas automaticamente. Um PostgreSQL acessível e `ConnectionStrings:DefaultConnection` são necessários. A origem produtiva da SPA/API não é definida neste repositório como uma implantação única; configure o proxy/reverse proxy para que `/api` alcance a API.

## 4. Backend: arquitetura e fluxo

O fluxo comum é: request HTTP → middleware (redirecionamento HTTPS em ambiente aplicável, headers de segurança e rate limiter) → autenticação por cookie → controller → consultas/alterações EF Core em `AppDbContext` → PostgreSQL → DTO/JSON e código HTTP. `[ApiController]` e Data Annotations fazem validações de contrato; cada controller trata regras e resultados de domínio. Não foi encontrada camada de serviços de aplicação ampla nem camada Repository.

`Program.cs` registra `AppDbContext`, armazenamento local de imagens, política de limite de cópias, `IPasswordHasher<Users>`, remetente de e-mail, migração em background das senhas antigas, autenticação e rate limiter. `UsersController` contém fluxos de conta, login, atualização e redefinição; `CardsController` implementa pesquisa e escrita de cartas; `DeckController` valida propriedade e limites; `FavoritesController` persiste a relação de favoritos.

### Contratos e rotas principais

Todas as rotas são relativas à origem da API. Detalhes dos filtros e dos DTOs podem ser consultados no README do backend e nos arquivos em `Controllers/` e `DTOs/`.

| Recurso | Rotas implementadas | Acesso |
|---|---|---|
| Método | Caminho | Finalidade e acesso |
|---|---|---|
| `POST` | `/users` | Cadastro; público |
| `POST` | `/users/login` | Login por e-mail/nome; público e limitado por IP |
| `POST` | `/users/logout` | Encerra sessão; autenticado |
| `GET` | `/users/me` | Lê o perfil próprio; autenticado |
| `PUT` | `/users/me` | Atualiza perfil e, opcionalmente, senha; autenticado |
| `GET` | `/users` | Retorna somente o usuário atual; autenticado |
| `GET`, `PUT`, `DELETE` | `/users/{id}` | Lê/atualiza/exclui apenas a própria conta; autenticado |
| `POST` | `/users/forgot-password` | Solicita recuperação; público, limitado; exige SMTP configurado para enviar e-mail |
| `POST` | `/users/reset-password` | Consome token e troca senha; público, limitado |
| `GET` | `/cards` | Lista catálogo com filtros; público |
| `GET` | `/cards/{id}` | Consulta carta; público |
| `POST`, `PUT` | `/cards`, `/cards/{id}` | Cria/edita carta e upload multipart; qualquer usuário autenticado |
| `DELETE` | `/cards/{id}` | Exclui carta; qualquer usuário autenticado; conflito se referenciada por deck |
| `GET` | `/decks`, `/decks/{id}` | Lista/consulta decks próprios; autenticado |
| `POST`, `PUT`, `DELETE` | `/decks`, `/decks/{id}` | Cria/renomeia/exclui deck próprio; autenticado |
| `PATCH` | `/decks/{deckId}/cards/{cardId}` | Adiciona quantidade à carta na seção; autenticado |
| `PUT` | `/decks/{deckId}/cards/{cardId}?section=Main` | Define quantidade na seção; autenticado |
| `DELETE` | `/decks/{deckId}/cards/{cardId}?section=Main` | Remove carta da seção; autenticado |
| `GET` | `/favorites` | Lista favoritos do usuário; autenticado |
| `POST`, `DELETE` | `/favorites/{cardId}` | Favorita/remove favorito; autenticado |

Login usa `emailOrName` e `password`; cadastro usa `name`, `email` e `senha`. A sessão é um cookie `WebYugiAuth` HttpOnly, SameSite=Lax, com duração deslizante de oito horas; não é JWT. A resposta de recuperação não revela se o e-mail existe. Os tokens de redefinição são aleatórios, persistidos como hash e expiram em 20 minutos. O endpoint permanece funcional somente com serviço SMTP e URL HTTPS de redefinição configurados.

### Persistência

O `AppDbContext` registra `users`, `cards`, `decks`, `deck_cards`, `user_favorite_cards` e `password_reset_tokens`. Usuário possui vários decks, favoritos e tokens de redefinição. `deck_cards` liga carta e deck, armazena quantidade e seção (`Main`, `Extra`, `Side`), com unicidade por deck/carta/seção e quantidade maior que zero. Favoritos usam chave composta usuário/carta. Exclusões de usuário/deck removem dados dependentes por cascade onde configurado; cartas referenciadas por deck têm exclusão restrita. As migrations versionam o schema. Não há seed/catalogador automático. Imagens são arquivos sob `WebYugi/uploads/cartas`, não blobs do banco; hospedagem precisa preservar o diretório e servir `/uploads`.

| Tabela | Campos de domínio observados | Chaves/relações relevantes |
|---|---|---|
| `users` | `Id`, `Name`, `Email`, identificadores normalizados, `Senha`, `SenhaHashed`, `PasswordVersion`, `DataCadastro` | PK `Id`; índices únicos filtrados para e-mail e nome normalizados |
| `cards` | `Id`, `Name`, `Type`, `Attribute`, `MonsterRace`, `Level`, `Attack`, `Defense`, `Description`, `ImageUrl`, `Archetype`, `Rarity` | PK `Id`; índices por nome, tipo e arquétipo |
| `decks` | `Id`, `UserId`, `Name`, `Description`, `CreatedAt` | PK `Id`; FK do proprietário para `users`; índice por `UserId` |
| `deck_cards` | `Id`, `DeckId`, `CardId`, `Quantity`, `Section` | PK `Id`; FKs para deck e carta; unique `(DeckId, CardId, Section)` e check `Quantity > 0` |
| `user_favorite_cards` | `UserId`, `CardId` | PK composta; FKs para usuário e carta |
| `password_reset_tokens` | `Id`, `UserId`, `TokenHash`, `ExpiresAt`, `UsedAt` | FK para usuário; índice único do hash e índice por usuário/expiração |

Os decks aceitam entre 0 e 60 cartas durante a montagem, exibem `IsValid` quando atingem pelo menos 40 e aplicam três cópias por carta por padrão via `DefaultCardCopyLimitPolicy`. Não foi encontrada integração de banlist externa ou carregamento de regras por formato.

## 5. Frontend: comportamento efetivamente implementado

| Rota da SPA | Comportamento observado no código |
|---|---|
| `/` | Apresentação pública e links de acesso |
| `/login` | Envia credenciais, recebe cookie por resposta e navega após sucesso |
| `/cadastro` | Cria conta pela API e oferece caminho para entrar |
| `/dashboard` | Valida sessão e carrega decks/favoritos para resumo |
| `/catalogo` | Exige sessão; lista cartas com busca e filtros; detalhes e favoritos |
| `/decks` | Exige sessão; cria/renomeia/exclui decks; rascunho local de cartas e salvamento de mudanças |
| `/conta` | Consulta e atualiza os dados do próprio perfil |

As rotas são selecionadas no cliente; a proteção é feita por chamadas autenticadas e redirecionamento da página, não por um guard global no roteador. O catálogo público da API não é exibido pela rota `/catalogo`, que valida uma sessão. Não existe tela de recuperação de senha, embora os endpoints estejam no backend. Também não há na SPA interface de administração/CRUD de cartas.

O construtor mantém mudanças em estado local e envia as diferenças sequencialmente ao salvar; se uma operação falha, mantém o rascunho e informa o erro. Cada chamada de mutação de cartas do deck é uma requisição própria, portanto um erro no meio pode deixar parte das alterações já persistidas; a UI tenta recarregar a lista base e mantém o rascunho para nova tentativa.

## 6. Integração SPA/API

O `apiRequest` chama `fetch('/api' + path)` com `credentials: 'include'`, define JSON quando apropriado, trata `204`, lê JSON/texto, e converte falha de rede/resposta HTTP em `ApiError`. Não há Bearer token no frontend. O proxy de desenvolvimento em Vite encaminha `/api` ao backend; cookies precisam atravessar a chamada. A produção precisa fornecer encaminhamento equivalente e servir imagens do backend acessíveis pelas URLs fornecidas.

| Fluxo | Caminho |
|---|---|
| Login | LoginPage → `POST /api/users/login` → validação/hash e emissão de cookie → DTO → navegação para área autenticada |
| Catálogo/filtros | CatalogPage → `GET /api/cards?...` → filtros EF sobre PostgreSQL → lista de `CardDto` → grade e diálogo de detalhes |
| Favorito | CatalogPage → `POST` ou `DELETE /api/favorites/{id}` → chave usuário/carta → atualização otimista da lista; em falha reverte o estado |
| Deck | DeckBuilderPage → `GET/POST/PUT/PATCH/DELETE /api/decks...` → propriedade e regras de cópias/limites → PostgreSQL → estado/rascunho atualizado |
| Perfil | AccountPage → `GET/PUT /api/users/me` → validação de identidade e, quando necessário, senha atual → perfil e nova sessão |

Frontend e backend concordam no uso de cookies e nos endpoints acima. O frontend não oferece chamadas para reset de senha nem operações de escrita no catálogo, embora os tipos/funções necessários para esses recursos possam não estar presentes na interface. O formato final deve ser mantido alinhado com os DTOs do backend.

## 7. Segurança e avaliação de riscos

### Prioridade alta

- **Escrita do catálogo sem papel administrativo:** qualquer usuário autenticado pode criar, editar ou excluir cartas. Isso permite alteração ou remoção de conteúdo por contas comuns. Antes de disponibilizar a API a usuários não confiáveis, restringir essas rotas a um papel/claim administrativo e revisar trilha de auditoria.
- **Cookie de sessão e implantação:** `SameSite=Lax` ajuda a limitar alguns envios cross-site, mas a autenticação é baseada em cookie e não foi observada política explícita de antiforgery. A API e a SPA devem ser implantadas com origem e proxy bem definidos; avaliar proteção CSRF conforme o modelo de hospedagem.
- **Uploads locais:** validação de extensão, tamanho e decodificação reduz arquivos inválidos, mas a pasta pública local exige persistência e configuração de servidor. Não foi verificado isolamento de uploads em produção, antivírus ou limites de armazenamento total. Revisar antes de aceitar uploads públicos em escala.

### Prioridade média

- **Atualizações de deck não são atômicas no frontend:** salvar as diferenças em várias requisições pode gravar parcialmente se uma etapa falhar. Avaliar endpoint de atualização em lote/transação, ou orientar claramente o estado parcial na UI.
- **Sem testes automatizados no repositório:** não foram encontrados projetos/pacotes de testes para backend ou frontend. Regras de senha, autorização, filtros, limite de cópias e fluxos integrados ficam sem regressão automatizada documentada.
- **Sem carga inicial de cartas:** uma instalação limpa terá catálogo vazio até que as cartas sejam inseridas. O frontend depende desse conteúdo para montar decks.
- **Fluxos de usuário incompletos na SPA:** recuperação/redefinição de senha e CRUD do catálogo não estão acessíveis pela interface atual, apesar dos endpoints existentes.
- **Estado de autenticação sem guard central:** páginas protegidas verificam sessão em seus próprios efeitos; isso aumenta duplicação e pode produzir estados de carregamento diferentes.

### Prioridade baixa

- `AppDbContext` é consumido diretamente por controllers; extrair serviços/repositories pode facilitar testes e evolução, mas não é requisito para o funcionamento presente.
- Existem tipos de request declarados no arquivo de endpoint e novamente como record aninhado em `UsersController`; consolidar contratos reduz risco de divergência.
- O catálogo é carregado como lista sem paginação observável no contrato consumido, o que pode aumentar custo à medida que o conjunto de cartas crescer.

## 8. Interface, acessibilidade e qualidade

Há estados de carregamento, erros e confirmação em operações principais; uso de landmarks, labels, textos de status e `aria` em componentes inspecionados; e CSS próprio para layout responsivo. Esta é uma inspeção estática: não foi realizada revisão visual em tamanhos de tela nem navegação com leitor de tela. A qualidade visual e a responsividade não são consideradas validadas por esta auditoria.

## 9. Testes e validação observáveis

Não há projeto de testes automatizados configurado no backend nem script de testes no `package.json` do frontend. O frontend disponibiliza `npm run build`; o backend tem build .NET e instruções operacionais no README. Esses comandos são possibilidades registradas nos manifestos/documentos, não resultados executados nesta auditoria. Não se afirma que banco, migrations, API ou fluxos manuais tenham sido executados nesta sessão.

## 10. Limites da investigação AI-First

Além de duas sessões com título WebYugi no índice local, o desenvolvedor forneceu três exportações de conversas históricas. Duas exportações são cópias idênticas de uma revisão arquitetural; outra reúne uma sequência maior de trabalho em frontend, autenticação e banco. Essas evidências permitem relacionar prompts reais a mudanças e verificações relatadas, mas não constituem o histórico completo do produto. As datas não aparecem nos textos anexados. Consulte [AI-PROMPTS.md](AI-PROMPTS.md) para os prompts selecionados, os resultados registrados e o motivo da seleção.

## 11. Recomendações

1. Restringir operações de escrita do catálogo e adicionar testes de autorização.
2. Definir implantação de SPA/API e proteção CSRF compatível com cookies.
3. Incluir experiência de recuperação de senha ou deixar explícito ao usuário que o recurso depende de canal externo.
4. Planejar carga inicial/importação de cartas e paginação do catálogo.
5. Criar testes para autenticação, propriedade de decks, limites, favoritos, filtros e integração EF/PostgreSQL.
6. Considerar atualização atômica das listas de cartas e persistência externa para imagens em ambiente com várias instâncias.
