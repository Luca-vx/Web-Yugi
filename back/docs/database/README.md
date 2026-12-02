# Modelo de dados

O modelo abaixo reflete as entidades e relações configuradas em `AppDbContext` e nas migrations atuais. Campos listados são os atributos de domínio principais; índices e restrições relevantes aparecem nas notas.

```mermaid
erDiagram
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
        enum Type
        enum Attribute
        enum MonsterRace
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
        long Id PK
        int UserId FK
        string TokenHash
        datetime ExpiresAt
        datetime UsedAt
    }

    USERS ||--o{ DECKS : possui
    DECKS ||--o{ DECK_CARDS : contem
    CARDS ||--o{ DECK_CARDS : incluida_em
    USERS ||--o{ USER_FAVORITE_CARDS : marca
    CARDS ||--o{ USER_FAVORITE_CARDS : favorita
    USERS ||--o{ PASSWORD_RESET_TOKENS : solicita
```

## Entidades

| Entidade | Responsabilidade |
|---|---|
| `Users` | Conta, identificadores normalizados, estado de senha/sessão e flag `IsAdmin`. `MustChangePassword` é mantida por compatibilidade, mas não condiciona o acesso administrativo. `SenhaHashed` distingue contas legadas durante migração. |
| `Card` | Registro do catálogo, incluindo tipo, atributos, estatísticas, descrição e metadados de imagem/arquetipo/raridade. |
| `Deck` | Deck pertencente a um usuário, com nome, descrição opcional e data de criação. |
| `DeckCard` | Associação entre deck e carta, com quantidade; unicidade por deck/carta. |
| `UserFavoriteCard` | Associação de favorito com chave primária composta por usuário e carta. |
| `PasswordResetToken` | Token de redefinição persistido como hash, com validade e data opcional de uso. |

## Integridade e persistência

Para criar um banco Neon vazio com o schema correspondente às migrations atuais, execute [`neon-schema.sql`](neon-schema.sql) uma única vez no SQL Editor do Neon. O script também registra essas migrations em `__EFMigrationsHistory`; portanto, a API pode iniciar sem tentar recriar as tabelas.

- Índices únicos filtrados protegem `NormalizedEmail` (comprimento de 3 a 254) e `NormalizedName` (3 a 100). O filtro permite preservar identificadores legados fora dos limites atuais sem duplicar valores válidos normalizados.
- `DeckCard` tem índice único composto `(DeckId, CardId)` e restrição `Quantity > 0`. Cada Deck representa somente o Main Deck.
- Excluir usuário remove decks, favoritos e tokens associados por cascade. Excluir deck remove suas entradas. Excluir carta é restrito quando ela aparece em deck; favoritos da carta são removidos por cascade.
- Imagens não são armazenadas como conteúdo no PostgreSQL. As novas imagens ficam no Cloudinary; o campo `ImageUrl` da carta mantém a URL HTTPS retornada. URLs de arquivos locais antigos podem permanecer no banco e continuam compatíveis com a rota estática legada.
- `IsAdmin` e `MustChangePassword` são colunas da tabela `users`, adicionadas pela migration `AddAdminRole` com padrão `false` para preservar as contas existentes.
- A aplicação cria o administrador inicial no startup após as migrations estarem aplicadas.
- Migrations versionam a estrutura, mas a aplicação não as executa automaticamente e não inclui carga inicial de cartas.
- Em bancos existentes, aplique a migration `20261130120000_RemoveDeckSections` antes de atualizar a API. Ela consolida associações repetidas do mesmo par Deck/carta, soma suas quantidades e remove a coluna de seção.

Enums armazenados como texto incluem tipo/atributo/raça da carta. A associação `DeckCard` não possui campo de seção. Consulte `Model/Enums/CatalogEnums.cs` para os enums do catálogo. O [README principal](../../README.md) descreve os comandos de migration.
