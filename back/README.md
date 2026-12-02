# WebYugi API

Backend REST do WebYugi: contas e sessões, catálogo de cartas, decks pessoais e favoritos. A API não implementa duelos em tempo real nem um motor de partidas.

## Funcionalidades

- Cadastro, login por e-mail/nome, logout, leitura e atualização do próprio perfil e exclusão da própria conta.
- Recuperação de senha por e-mail configurável.
- Consulta autenticada do catálogo com filtros; operações de escrita para cartas são exclusivas de administradores.
- CRUD de decks limitados ao proprietário, com cartas somente no Main Deck.
- Favoritos por usuário.
- Upload de imagens de cartas para o Cloudinary, mantendo no PostgreSQL a URL retornada.

> **Administrador inicial:** a conta é criada durante a inicialização quando ainda não existe uma conta com o e-mail configurado. Preencha `ADMIN_INITIAL_PASSWORD` no arquivo local `WebYugi/.env` antes de iniciar a API; não há senha padrão embutida no código.

## Tecnologias e organização

- C# com ASP.NET Core no .NET 10 para API e middleware HTTP.
- Entity Framework Core 10 e Npgsql para persistência e migrations.
- PostgreSQL como banco de dados.
- ASP.NET Core `PasswordHasher` para hashes de senha (PBKDF2, salt individual, 210.000 iterações).
- Cookies de autenticação HttpOnly; o projeto não usa JWT.
- Swashbuckle para Swagger em Development; SkiaSharp para validar imagens enviadas.
- Cloudinary Upload API para armazenar imagens de cartas fora do filesystem do backend.

```text
WebYugi/
  Controllers/      rotas REST, validação de entrada e respostas HTTP
  DTOs/             contratos HTTP
  Exceptions/       erros de aplicação tipados
  Infrastructure/   AppDbContext e mapeamentos EF Core
  Migrations/       histórico versionado do schema
  Model/            entidades e enums
  Repositories/     persistência dos módulos via EF Core
  Services/         casos de uso, regras de negócio e serviços auxiliares
  Program.cs        registro de serviços, autenticação, middleware e rotas
  appsettings.example.json
```

`WebYugi.Tests/` contém testes de segurança administrativa, seed e validação de Decks.

O backend segue a arquitetura em camadas definida em [`CODEX.md`](../CODEX.md): os controllers delegam os fluxos de conta, catálogo, Decks, favoritos e administração a services; cada módulo usa repositories para persistir dados pelo EF Core. `AppDbContext` continua sendo utilizado diretamente por componentes de infraestrutura, autorização e inicialização quando apropriado.

Para detalhes do fluxo entre componentes e do modelo relacional, consulte [Arquitetura](docs/architecture/README.md) e [Banco de dados](docs/database/README.md). A [referência da API](docs/api/README.md) resume os grupos de rotas e seus limites; os contratos completos estão descritos abaixo.

## Configuração

### Banco

| Chave | Necessária | Descrição |
|---|---:|---|
| `DATABASE_URL` | Recomendada em Railway/Neon | URL PostgreSQL (`postgresql://usuario:senha@host/banco?sslmode=require`) |
| `ConnectionStrings__DefaultConnection` | Sim, se `DATABASE_URL` não estiver definida | Connection string do PostgreSQL no formato Npgsql |

Exemplo local: `Host=localhost;Port=5432;Database=cartas;Username=webyugi;Password=...`. Para Neon, use a connection string fornecida pelo painel e mantenha TLS (`SSL Mode=Require`). Em produção, cadastre esses valores nas variáveis/segredos do serviço Railway, nunca no repositório.

### Imagens de cartas

Para habilitar uploads, configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` no `WebYugi/.env` local e nas variáveis protegidas do serviço Railway. Os valores ficam no painel do Cloudinary em **Settings > API Keys**. O backend inicia sem essas configurações, mas tentativas de upload falham até que sejam preenchidas. Mantenha o segredo fora do frontend e do Git.

### Railway + Neon

1. Crie um projeto e um banco no Neon. Copie a connection string PostgreSQL do painel; para deploy, prefira o endpoint pooled (host com `-pooler`) se disponível. Guarde a senha como segredo.
2. No serviço do backend no Railway, adicione `DATABASE_URL` com a URL completa copiada do Neon. O código entende `postgres://` e `postgresql://` e sempre ativa TLS. Também é possível configurar `ConnectionStrings__DefaultConnection` no formato Npgsql.
3. Inicialize o schema no banco Neon vazio executando [`docs/database/neon-schema.sql`](docs/database/neon-schema.sql) no SQL Editor do Neon. Esse script cria as tabelas e registra as migrations atuais; assim a API não tenta recriar tabelas ao aplicar migrations depois.
4. Cadastre `ADMIN_INITIAL_PASSWORD` forte e `ADMIN_INITIAL_EMAIL`/`ADMIN_INITIAL_NAME` como variáveis Railway. Depois, implante a API. No primeiro start, o serviço cria o administrador inicial.
5. Teste uma rota autenticada como `GET /cards`, enviando a sessão. `200` (mesmo com `[]`) confirma que API e banco estão se comunicando. Confira os logs Railway caso a conexão falhe.

O Railway deve executar o backend e o Neon deve ser acessível pela internet; não use `localhost` na URL Neon. O banco e a API são serviços separados, então configure o segredo no serviço da API. Se o Neon suspender o compute por inatividade, a primeira conexão pode demorar alguns segundos. Para um banco Neon já existente com dados, não rode o SQL de banco vazio: faça backup e aplique/valide migrations em um ambiente de staging.

### E-mail de recuperação (opcional)

Defina por ambiente ou gerenciador de segredos:

| Variável | Descrição |
|---|---|
| `Email__SmtpHost` | Host SMTP |
| `Email__SmtpPort` | Porta SMTP TLS (padrão 587) |
| `Email__Username` | Usuário SMTP, se necessário |
| `Email__Password` | Senha SMTP; não commitar |
| `Email__From` | Remetente verificado |
| `Email__PasswordResetUrl` | URL HTTPS da página que receberá `?token=...` |

Sem uma configuração SMTP válida e URL HTTPS, `POST /users/forgot-password` continua retornando uma mensagem genérica, mas nenhum e-mail é enviado. O frontend ainda não oferece a página de redefinição.

## Autenticação e segurança

- Login cria o cookie `WebYugiAuth`, com `HttpOnly` e `SameSite=Lax`, duração de 8 horas e renovação deslizante. HTTPS é obrigatório fora de Development.
- Chamadas autenticadas devem preservar o cookie; não há token Bearer/JWT para enviar.
- Login e rotas de recuperação de senha compartilham um limite de 10 solicitações por endereço IP a cada 10 minutos (`429` ao exceder).
- Senhas novas e redefinidas: 8–128 caracteres, maiúscula, minúscula, número e símbolo; senhas comuns e dados de identificação são recusados.
- Senhas antigas em texto puro são convertidas em lotes pelo serviço de background após a migration; login válido também migra a conta individualmente.
- Tokens de recuperação são aleatórios, guardados em hash, expiram em 20 minutos e são de uso único.
- Headers de segurança são adicionados pela API; HSTS e HTTPS redirect são habilitados fora de Development.

## Rotas da API

Prefixos abaixo são relativos à origem do backend (por exemplo `https://localhost:7146`). A API lê/escreve JSON, exceto upload de carta (`multipart/form-data`). `401` indica sessão ausente/inválida, `403` acesso proibido, `404` recurso não encontrado, `409` conflito/regra de domínio, `429` limite de tentativas. DTO inválido costuma resultar em `400` via `[ApiController]`.

### Usuários — `/users`

| Método e rota | Acesso | Entrada | Resposta |
|---|---|---|---|
| `POST /users` | Público | `{ "name": "Duelista", "email": "duelista@example.com", "senha": "SenhaForte1!" }` | `201` usuário; `400` validação; `409` conflito de nome/e-mail |
| `POST /users/login` | Público, limitado | `{ "emailOrName": "duelista@example.com", "password": "SenhaForte1!" }` | `200` usuário e cookie; `401` credenciais inválidas; `429` limite |
| `POST /users/logout` | Autenticado | Sem body | `204`; encerra sessão |
| `GET /users/me` | Autenticado | — | `200` próprio perfil |
| `PUT /users/me` | Autenticado | `{ "name": "Novo nome", "email": "novo@example.com", "senha": "NovaSenha1!", "senhaAtual": "SenhaForte1!" }` | `200` perfil atualizado; senha e senhaAtual opcionais, porém ambas necessárias para trocar senha; `400`, `401` ou `409` em caso de erro |
| `GET /users` | Autenticado | — | `200` lista contendo apenas a conta atual |
| `GET /users/{id}` | Autenticado | ID inteiro | `200` própria conta; `403` para outra; `404` se não existir |
| `PUT /users/{id}` | Autenticado | Mesmo body de `PUT /users/me` | Atualiza somente a própria conta; `204`, `403` ou `404` |
| `DELETE /users/{id}` | Autenticado | ID inteiro | Exclui a própria conta; `204`, `403` ou `404` |
| `POST /users/forgot-password` | Público, limitado | `{ "email": "duelista@example.com" }` | `202` com resposta genérica, independentemente de a conta existir |
| `POST /users/reset-password` | Público, limitado | `{ "token": "token-recebido-no-email", "newPassword": "NovaSenha1!" }` | `204`; `400` token inválido/expirado ou senha rejeitada |

### Cartas — `/cards`

`type`: `Monster`, `Spell`, `Trap`; `attribute`: `Dark`, `Light`, `Earth`, `Water`, `Fire`, `Wind`, `Divine`; `monsterRace` aceita os valores do enum, como `Dragon` e `Spellcaster`.

| Método e rota | Acesso | Parâmetros/entrada | Resposta |
|---|---|---|---|
| `GET /cards` | Usuário autenticado | Query opcionais: `search`, `type`, `attribute`, `monsterRace`, `minAttack`, `maxAttack`, `minDefense`, `maxDefense`, `minLevel`, `maxLevel`, `archetype`, `rarity`, `description` | `200` lista ordenada por nome |
| `GET /cards/{id}` | Usuário autenticado | ID inteiro | `200` carta; `404` ausente |
| `POST /cards` | Administrador | Multipart: `name`, `type`, `description`; opcionais `attribute`, `monsterRace`, `level`, `attack`, `defense`, `archetype`, `rarity`, `image` | `201`; arquivo de imagem até 5 MB; `400` validação/upload inválido |
| `PUT /cards/{id}` | Administrador | Mesmo formulário multipart | `200` carta atualizada; `404` ausente |
| `DELETE /cards/{id}` | Administrador | ID inteiro | `204`; `409` carta referenciada em deck |

Validações: nome obrigatório até 200 caracteres; nível entre 0 e 13; arquétipo até 100 e raridade até 50. Imagem aceita JPG/JPEG, PNG, WEBP e GIF, limitada a 5 MB e verificada por decoder. A leitura permanece pública; toda alteração do catálogo exige administrador.

### Administração — `/api/admin`

Todas as rotas administrativas exigem sessão e confirmação de que o usuário continua marcado como administrador no banco. Assim, alterações ou revogações de `IsAdmin` têm efeito na próxima requisição, mesmo com cookie ainda válido. A flag `MustChangePassword` não restringe o acesso administrativo.

| Método e rota | Finalidade |
|---|---|
| `GET /api/admin/users?search=termo` | Lista usuários sem senha/hash; busca por nome e e-mail |
| `GET /api/admin/users/{id}` | Consulta os dados cadastrais permitidos |
| `PUT /api/admin/users/{id}` | Atualiza nome e e-mail (`{ "name": "Nome", "email": "email@example.com" }`) |

O gerenciamento do catálogo reutiliza `POST`, `PUT` e `DELETE /cards` existentes, protegidos pela mesma política administrativa. Usuários comuns nunca recebem uma operação de alteração de `IsAdmin`. O endpoint de exclusão de conta não permite que um administrador apague a própria conta.

Exemplo:

```http
GET /cards?search=Drag%C3%A3o&type=Monster&minAttack=2000
Cookie: WebYugiAuth=<sessão autenticada>
```

### Decks — `/decks`

Todas as rotas exigem autenticação e verificam a propriedade do deck.

| Método e rota | Entrada/query | Resposta |
|---|---|---|
| `GET /decks` | — | `200` decks do usuário |
| `GET /decks/{id}` | ID inteiro | `200` deck; `404` ausente ou de outro usuário |
| `POST /decks` | `{ "name": "Dragões" }` | `201` deck criado |
| `PUT /decks/{id}` | `{ "name": "Novo nome" }` | `200` deck atualizado |
| `DELETE /decks/{id}?confirmed=true` | ID inteiro e confirmação explícita | `204`; `400` se não confirmado |
| `PATCH /decks/{deckId}/cards/{cardId}` | `{ "quantity": 1 }` | `200` deck atualizado; `409` se violar limites |
| `PUT /decks/{deckId}/cards/{cardId}` | `{ "quantity": 2 }` | `200` deck atualizado; `409` se violar limites |
| `DELETE /decks/{deckId}/cards/{cardId}` | — | `200` deck atualizado |

Nome obrigatório com até 150 caracteres; quantidade de cópias de 1–3. Cada Deck contém somente o Main Deck; não há campo de seção. Deck pode ser incompleto. `IsValid` informa se soma 40–60 cartas; o máximo de 60 e três cópias por carta é aplicado nas mutações.

### Favoritos — `/favorites`

Todas as rotas exigem autenticação.

| Método e rota | Resposta |
|---|---|
| `GET /favorites` | `200` cartas favoritas da conta |
| `POST /favorites/{cardId}` | `204`; `404` se carta não existir; repetição é idempotente |
| `DELETE /favorites/{cardId}` | `204`, inclusive se não era favorito |

## Persistência e uploads

`AppDbContext` define as tabelas `users`, `cards`, `decks`, `deck_cards`, `user_favorite_cards` e `password_reset_tokens`. Decks/favoritos/tokens pertencem ao usuário; exclusões relacionadas usam cascade onde configurado. Cartas usadas em decks têm exclusão restrita. As imagens são enviadas ao Cloudinary pela API; o backend valida os arquivos (JPG/JPEG, PNG, WEBP ou GIF, até 5 MB) e salva no banco a URL segura retornada.

Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` em `WebYugi/.env` local ou nas variáveis protegidas do serviço de hospedagem. O `API_SECRET` deve permanecer exclusivamente no backend. URLs de imagens locais antigas continuam sendo servidas pelo caminho estático legado, mas novos uploads usam o Cloudinary.

O diagrama e a descrição das chaves estão em [Banco de dados](docs/database/README.md).

## Verificação

### Formatação e análise estática

O backend usa o `dotnet format` do SDK .NET 10 e os analyzers Roslyn incluídos no SDK, sem pacote adicional. A configuração em `.editorconfig` e `Directory.Build.props` padroniza espaços, fim de linha, chaves, `using`, modificadores de acesso, namespaces e nomes. A análise mede complexidade ciclomática com limite 10 e inclui diagnóstico de manutenibilidade.

Execute na raiz do repositório:

```powershell
dotnet format whitespace back/WebYugi.slnx --verify-no-changes
dotnet format analyzers back/WebYugi.slnx --verify-no-changes --diagnostics CA1502 IDE0005
```

Para aplicar a formatação automaticamente, remova `--verify-no-changes` de `dotnet format whitespace`. Conforme `CODEX.md`, os limites desejados são 30 linhas por método, 300 por classe, 4 parâmetros e 3 níveis de aninhamento; o SDK não tem contadores nativos para esses critérios, então permanecem diretrizes de revisão. A análise também verifica imports não utilizados e não substitui testes.

O comando conjunto do backend e frontend é `./scripts/validate-style.ps1` na raiz. Execute os testes de backend com `dotnet test back/WebYugi.Tests/WebYugi.Tests.csproj`.

```bash
dotnet build WebYugi/WebYugi.csproj
dotnet test WebYugi.slnx
```

Os testes cobrem criação idempotente e segura do administrador, colisão com conta comum, autorização baseada na flag `IsAdmin` e contratos que impedem elevação pública. Para validar persistência e rotas com PostgreSQL, aplique migrations e inicie a API; migrations não são executadas automaticamente.
