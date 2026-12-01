# Arquitetura C4 — Yu-Gi-Oh! Deck Builder

Este documento descreve a arquitetura observada no projeto e usa nomes de pastas, classes e tecnologias presentes no código atual. Os diagramas detalham os níveis de contexto, containers e componentes.

## C4 Nível 1 — Diagrama de Contexto

O sistema oferece catálogo de cartas e gerenciamento de Decks pessoais. O Visitante pode conhecer a aplicação e criar uma conta; o Jogador consulta cartas e gerencia seus dados e Decks; o Administrador gerencia usuários e o catálogo.

```mermaid
flowchart LR
    visitor["Visitante"]
    player["Usuário Jogador"]
    admin["Administrador"]
    system["Yu-Gi-Oh! Deck Builder<br/>Aplicação web de catálogo e Deck Builder"]

    visitor -->|"Acessa a página inicial, cadastra-se e faz login"| system
    player -->|"Consulta o catálogo, favoritos, perfil e seus Decks"| system
    admin -->|"Gerencia usuários e administra o catálogo"| system
```

## C4 Nível 2 — Diagrama de Containers

O frontend e o backend são aplicações separadas. O frontend React consome a API ASP.NET Core, que acessa o PostgreSQL por Entity Framework Core e Npgsql e envia imagens de cartas ao Cloudinary.

```mermaid
flowchart TB
    visitor["Visitante"]
    player["Usuário Jogador"]
    admin["Administrador"]

    subgraph system["Yu-Gi-Oh! Deck Builder"]
        web["Web Application<br/>React SPA / React Router<br/>Interface, catálogo, Decks, favoritos e administração"]
        api["Backend MVC / API<br/>ASP.NET Core / Controllers / JSON / autenticação por cookie"]
        db[("PostgreSQL Database<br/>Persistência relacional")]

        web -->|"API REST / JSON em /api"| api
        api -->|"Entity Framework Core / Npgsql / SQL"| db
    end

    cloudinary[("Cloudinary<br/>Armazenamento e entrega de imagens")]
    api -->|"Upload API / HTTPS / JSON e multipart"| cloudinary

    visitor -->|"Navegador / HTTPS em produção"| web
    player -->|"Navegador / HTTPS em produção"| web
    admin -->|"Navegador / HTTPS em produção"| web
```

| Container | Responsabilidade observada | Tecnologias presentes |
|---|---|---|
| Web Application | Interface pública e autenticada para catálogo, perfil, favoritos, Deck Builder e administração. | React, TypeScript, React Router e Vite. |
| Backend MVC / API | Endpoints REST, autenticação, autorização, operações de usuários, cartas, Decks e favoritos. | ASP.NET Core, C#, controllers e JSON. |
| PostgreSQL Database | Persistência de usuários, cartas, Decks, cartas nos Decks, favoritos e tokens de redefinição. | PostgreSQL via EF Core e Npgsql. |
| Cloudinary | Armazenamento e entrega das imagens enviadas ao catálogo; a URL retornada fica em `Card.ImageUrl`. | Cloudinary Upload API via HTTPS. |

O Vite encaminha `/api` durante o desenvolvimento. No deploy documentado, os rewrites da aplicação Web encaminham as chamadas para o backend. O backend envia imagens de cartas ao Cloudinary e pode enviar e-mail de redefinição quando o SMTP está configurado; esses recursos são detalhados no nível de componentes.

## C4 Nível 3 — Diagrama de Componentes do Backend

Para facilitar a leitura, o nível 3 está dividido em dois diagramas: o primeiro mostra o caminho principal das requisições por camada; o segundo reúne autenticação, tratamento de erros e serviços auxiliares. Os nomes representam componentes existentes no código. `AppDbContext` é acessado pelos repositories para persistência.

### Fluxo principal por camadas

```mermaid
flowchart TB
    subgraph actors["Atores"]
        direction LR
        visitor["Visitante"]
        player["Usuário Jogador"]
        admin["Administrador"]
    end

    subgraph presentation["Apresentação — Controllers e contratos HTTP"]
        direction LR
        UsersController["UsersController"]
        CardsController["CardsController"]
        DeckController["DeckController"]
        FavoritesController["FavoritesController"]
        AdminUsersController["AdminUsersController"]
        DTOs["DTOs<br/>entrada e saída"]
    end

    subgraph application["Aplicação — Services"]
        direction LR
        UserAccountService["UserAccountService"]
        CardCatalogService["CardCatalogService"]
        DeckService["DeckService"]
        FavoriteService["FavoriteService"]
        AdminUserService["AdminUserService"]
        DeckValidationService["DeckValidationService"]
    end

    subgraph persistence["Persistência — Repositories"]
        direction LR
        UserRepository["UserRepository"]
        CardRepository["CardRepository"]
        DeckRepository["DeckRepository"]
        FavoriteRepository["FavoriteRepository"]
        AdminUserRepository["AdminUserRepository"]
    end

    AppDbContext["AppDbContext<br/>Entity Framework Core"]
    postgres[("PostgreSQL")]

    visitor -->|"Cadastro e login"| UsersController
    player -->|"Conta"| UsersController
    player -->|"Consulta e pesquisa"| CardsController
    player -->|"Decks"| DeckController
    player -->|"Favoritos"| FavoritesController
    admin -->|"Login"| UsersController
    admin -->|"Usuários"| AdminUsersController
    admin -->|"Catálogo"| CardsController

    UsersController -.-> DTOs
    CardsController -.-> DTOs
    DeckController -.-> DTOs
    FavoritesController -.-> DTOs
    AdminUsersController -.-> DTOs

    UsersController --> UserAccountService --> UserRepository
    CardsController --> CardCatalogService --> CardRepository
    DeckController --> DeckService --> DeckRepository
    FavoritesController --> FavoriteService --> FavoriteRepository
    AdminUsersController --> AdminUserService --> AdminUserRepository
    DeckService --> DeckValidationService

    UserRepository --> AppDbContext
    CardRepository --> AppDbContext
    DeckRepository --> AppDbContext
    FavoriteRepository --> AppDbContext
    AdminUserRepository --> AppDbContext
    AppDbContext --> postgres
```

### Modelo e recursos de apoio

```mermaid
flowchart TB
    subgraph startup["Inicialização — Program.cs"]
        direction LR
        host["Program.cs<br/>configuração e registro"]
        LegacyPasswordMigrationService["LegacyPasswordMigrationService"]
        InitialAdminSeeder["InitialAdminSeeder"]
    end

    subgraph security["Segurança e erros"]
        direction LR
        auth["Autenticação por cookie"]
        AdminAuthorization["AdminOnlyHandler<br/>AdminOnlyRequirement"]
        errors["ApplicationErrorException"]
        middleware["ApiExceptionMiddleware"]
    end

    subgraph helpers["Serviços auxiliares"]
        direction LR
        PasswordPolicy["PasswordPolicy"]
        PasswordHasher["PasswordHasher de Users"]
        PasswordResetEmailSender["PasswordResetEmailSender"]
        CardCopyLimitPolicy["DefaultCardCopyLimitPolicy"]
        CardImageStorage["CloudinaryCardImageStorage"]
    end

    subgraph domain["Model — entidades persistidas"]
        direction LR
        Users["Users"]
        Card["Card"]
        Deck["Deck"]
        DeckCard["DeckCard"]
        UserFavoriteCard["UserFavoriteCard"]
        PasswordResetToken["PasswordResetToken"]
    end

    UserRepository["UserRepository"]
    DeckValidationService["DeckValidationService"]
    CardCatalogService["CardCatalogService"]
    UserAccountService["UserAccountService"]
    AppDbContext["AppDbContext / EF Core"]
    cloudinary[("Cloudinary<br/>imagens de cartas")]
    smtp["Servidor SMTP<br/>(quando configurado)"]
    postgres[("PostgreSQL")]

    host --> auth
    host --> middleware
    host --> LegacyPasswordMigrationService
    host --> InitialAdminSeeder
    auth --> AdminAuthorization --> UserRepository
    LegacyPasswordMigrationService --> UserRepository
    InitialAdminSeeder --> UserRepository

    UserAccountService --> PasswordPolicy
    UserAccountService --> PasswordHasher
    UserAccountService --> PasswordResetEmailSender --> smtp
    InitialAdminSeeder --> PasswordPolicy
    InitialAdminSeeder --> PasswordHasher
    DeckValidationService --> CardCopyLimitPolicy
    CardCatalogService --> CardImageStorage --> cloudinary

    errors -.->|"Exceções de aplicação"| middleware
    UserRepository --> AppDbContext
    AppDbContext --> Users
    AppDbContext --> Card
    AppDbContext --> Deck
    AppDbContext --> DeckCard
    AppDbContext --> UserFavoriteCard
    AppDbContext --> PasswordResetToken
    AppDbContext --> postgres
```

### Controllers e responsabilidades

| Controller | Responsabilidade observada |
|---|---|
| `UsersController` | Cadastro, login/logout, dados da própria conta e recuperação de senha. |
| `CardsController` | Consulta, pesquisa, filtros, detalhes e operações administrativas do catálogo. |
| `DeckController` | Criação, consulta, renomeação, exclusão e alterações das cartas nos Decks do usuário autenticado. |
| `FavoritesController` | Listagem, inclusão e remoção dos favoritos do usuário autenticado. |
| `AdminUsersController` | Consulta e atualização de usuários por meio da política administrativa. |

Os controllers recebem requisições e traduzem os resultados em respostas HTTP. As regras e operações de aplicação ficam nos services; a persistência dos módulos funcionais passa pelos repositories.

### Services e repositories

| Componente | Responsabilidade |
|---|---|
| `UserAccountService` | Cadastro, login, recuperação de senha e atualização/exclusão da própria conta. |
| `CardCatalogService` | Consulta e manutenção administrativa do catálogo, incluindo gestão das imagens. |
| `DeckService` | Operações sobre Decks próprios, inclusão, alteração e remoção de cartas. |
| `DeckValidationService` | Limites de quantidade total e cópias por carta. |
| `FavoriteService` | Consulta e manutenção dos favoritos do usuário. |
| `AdminUserService` | Busca e atualização cadastral de usuários por administradores. |
| Repositories | Encapsulam consultas, alterações, salvamento e transações do EF Core para cada módulo. |
| `ApiExceptionMiddleware` | Converte erros de aplicação e falhas não tratadas em respostas HTTP padronizadas e registra falhas internas. |

### DTOs, modelos e serviços auxiliares

| Elemento existente | Responsabilidade observada |
|---|---|
| DTOs | Contratos de entrada e saída usados pelos endpoints. |
| `Users` | Conta, credenciais, dados cadastrais e indicador administrativo. |
| `Card` | Dados e características das cartas do catálogo. |
| `Deck` | Identidade, proprietário, nome, descrição e data de criação do Deck. |
| `DeckCard` | Associação entre Deck e carta, com quantidade. Cada Deck contém somente cartas do Main Deck. |
| `UserFavoriteCard` | Associação de favorito entre usuário e carta. |
| `PasswordResetToken` | Token de redefinição vinculado ao usuário, com expiração e estado de uso. |
| `PasswordPolicy` | Verificação da política de senha usada no cadastro e na criação do administrador inicial. |
| `PasswordHasher<Users>` | Hash e verificação das senhas via ASP.NET Core Identity. |
| `PasswordResetEmailSender` | Envio de e-mail para redefinição quando o SMTP está configurado. |
| `DefaultCardCopyLimitPolicy` | Limite padrão de três cópias da mesma carta por Deck. |
| `CloudinaryCardImageStorage` | Validação de imagem, upload e remoção dos ativos gerenciados no Cloudinary. |
| `LegacyPasswordMigrationService` | Migração em segundo plano de credenciais legadas para hashes. |
| `InitialAdminSeeder` | Verificação ou criação da conta administrativa inicial na inicialização. |
| `AdminOnlyHandler` / `AdminOnlyRequirement` | Autorização administrativa baseada na flag da conta no banco. |
| `AppDbContext` | Mapeamento EF Core e acesso às entidades persistidas. |
| `DatabaseConnection` | Resolução da configuração de conexão PostgreSQL. |

## Modelo conceitual persistido

O modelo abaixo corresponde às entidades atuais do backend e seus relacionamentos persistidos.

```mermaid
erDiagram
    USERS ||--o{ DECKS : possui
    DECKS ||--o{ DECK_CARDS : contem
    CARDS ||--o{ DECK_CARDS : referenciada
    USERS ||--o{ USER_FAVORITE_CARDS : possui
    CARDS ||--o{ USER_FAVORITE_CARDS : favoritada
    USERS ||--o{ PASSWORD_RESET_TOKENS : solicita

    USERS {
        int Id PK
        string Name
        string Email
        string NormalizedName
        string NormalizedEmail
        string Senha
        bool SenhaHashed
        int PasswordVersion
        bool IsAdmin
        bool MustChangePassword
        datetime DataCadastro
    }

    CARDS {
        int Id PK
        string Name
        string Type
        string Attribute
        string MonsterRace
        int Level
        int Attack
        int Defense
        string Description
        string ImageUrl
        string Archetype
        string Rarity
    }

    DECKS {
        int Id PK
        int UserId FK
        string Name
        string Description
        datetime CreatedAt
    }

    DECK_CARDS {
        int Id PK
        int DeckId FK
        int CardId FK
        int Quantity
    }

    USER_FAVORITE_CARDS {
        int UserId PK, FK
        int CardId PK, FK
    }

    PASSWORD_RESET_TOKENS {
        bigint Id PK
        int UserId FK
        string TokenHash
        datetime ExpiresAt
        datetime UsedAt
    }
```

Um usuário pode possuir vários Decks; cada Deck pertence a um único usuário. `DeckCard` materializa a relação entre Deck e Card e guarda a quantidade da carta. O sistema contempla somente o Main Deck, sem distinção de seção. Favoritos têm chave composta por usuário e carta; tokens de redefinição pertencem a um usuário.

## Fluxos implementados

### Cadastro e autenticação

1. O Visitante envia cadastro ou credenciais a `UsersController`.
2. `UserAccountService` aplica as regras, coordena o repositório e trata senhas e recuperação.
3. `UserRepository` persiste ou consulta os dados pelo `AppDbContext`.
4. `PasswordPolicy` e `PasswordHasher<Users>` são usados nos fluxos correspondentes.
5. No login bem-sucedido, a autenticação por cookie estabelece a sessão.

### Alteração de um Deck

1. O Jogador envia uma operação a `DeckController` com a sessão autenticada.
2. `DeckService` solicita ao `DeckRepository` o Deck filtrado pelo identificador e proprietário.
3. `DeckValidationService` valida os limites de cartas e usa `DefaultCardCopyLimitPolicy` para obter o limite de cópias.
4. `DeckRepository` aplica alterações em transação e persiste por `AppDbContext`.
5. O controller retorna o Deck atualizado; `ApiExceptionMiddleware` normaliza erros de aplicação e falhas não tratadas.

O backend permite a montagem até 60 cartas e indica como válido o Deck com pelo menos 40. A política padrão permite três cópias de cada carta. A associação `DeckCard` persiste apenas a carta e sua quantidade.
