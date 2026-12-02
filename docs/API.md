# Contrato da API WebYugi

Este documento descreve as rotas implementadas pelo backend neste repositório. A fonte do contrato é o código dos controllers, DTOs, configuração HTTP e autenticação.

## Sumário

- [Visão geral](#visão-geral)
- [Padrões de comunicação](#padrões-de-comunicação)
- [Autenticação e autorização](#autenticação-e-autorização)
- [Códigos de resposta e erros](#códigos-de-resposta-e-erros)
- [Usuários e autenticação](#usuários-e-autenticação)
- [Catálogo de cartas](#catálogo-de-cartas)
- [Decks](#decks)
- [Favoritos](#favoritos)
- [Administração de usuários](#administração-de-usuários)
- [DTOs e estruturas de dados](#dtos-e-estruturas-de-dados)
- [Entidades internas](#entidades-internas)
- [Exemplos cURL](#exemplos-curl)
- [Rotas auxiliares fora dos controllers](#rotas-auxiliares-fora-dos-controllers)

## Visão geral

- **Nome:** API WebYugi.
- **Objetivo:** fornecer cadastro e autenticação, conta, consulta e manutenção do catálogo, gerenciamento de Decks próprios e favoritos, além de operações administrativas de usuários.
- **Backend:** C#, ASP.NET Core MVC Web API, Entity Framework Core e Npgsql/PostgreSQL.
- **Comunicação:** HTTP com endpoints REST. Em produção, o backend redireciona HTTP para HTTPS; o cliente web encaminha chamadas por proxy/rewrites.
- **Formato:** JSON para corpos de entrada/saída em geral. A manutenção de cartas recebe `multipart/form-data`. Respostas `204 No Content` e alguns erros não têm corpo.
- **URL base:** Os perfis locais do backend usam `https://localhost:7146` e `http://localhost:5292` em Development.
- **Swagger:** `/swagger` e o documento OpenAPI padrão `/swagger/v1/swagger.json` são habilitados somente em Development.

As rotas abaixo são relativas à origem do backend. A maioria dos controllers não tem prefixo `/api`: suas rotas começam em `/users`, `/cards`, `/decks` e `/favorites`. A rota de administração de usuários inclui `/api` no próprio atributo: `/api/admin/users`.

## Padrões de comunicação

### Cabeçalhos e formatos

| Situação | Cabeçalhos e formato |
|---|---|
| Requisição com JSON | `Content-Type: application/json`; os campos JSON usam camelCase. |
| Resposta JSON | `Accept: application/json` é recomendado. A API serializa propriedades em camelCase. |
| Cadastro/edição de carta | `Content-Type: multipart/form-data` com boundary gerado pelo cliente. Envie os campos do formulário e, opcionalmente, `image`. |
| Sessão autenticada | Envie o cookie `WebYugiAuth`. Navegadores o enviam automaticamente quando a chamada usa credenciais/cookies. Não há autenticação Bearer/JWT. |
| Resposta sem corpo | `204 No Content`; não se espera JSON. |

Os exemplos de enumeração em JSON são strings graças a `JsonStringEnumConverter`. Datas `DateTime` são serializadas pelo `System.Text.Json` em formato ISO 8601; os valores criados pelo backend usam UTC. Campos anuláveis são retornados como `null` quando não preenchidos.

### Filtros, ordenação e paginação

- `GET /cards` exige sessão autenticada, combina todos os filtros informados e ordena o resultado por nome crescente. Não há paginação implementada.
- `GET /api/admin/users` filtra por trecho de nome ou e-mail e ordena por nome crescente. Não há paginação implementada.
- As demais listas não expõem parâmetros de paginação ou ordenação.
- Os filtros textuais de cartas e a busca administrativa usam comparação `ILIKE` do PostgreSQL, sem distinção entre maiúsculas e minúsculas.

## Autenticação e autorização

A autenticação usa cookie de sessão `WebYugiAuth`, `HttpOnly`, `SameSite=Lax`, expiração deslizante de oito horas. Em produção o cookie é `Secure`; em Development, a política é `SameAsRequest`. Login e cadastro recebem JSON; após login bem-sucedido, o backend envia o cookie em `Set-Cookie` e também retorna um `UserDto`.

Use o cookie recebido nas chamadas autenticadas. Em cURL, armazene-o com `-c cookies.txt` e reenvie-o com `-b cookies.txt`. O backend valida a versão da senha na sessão; uma troca de senha invalida sessões anteriores quando forem validadas novamente.

| Acesso | Rotas |
|---|---|
| Público | `POST /users`, `POST /users/login`, `POST /users/forgot-password`, `POST /users/reset-password` |
| Usuário autenticado | `POST /users/logout`, `GET/PUT /users/me`, `GET /users`, `GET/PUT/DELETE /users/{id}`, `GET /cards`, `GET /cards/{id}`, todas as rotas `/decks`, todas as rotas `/favorites` |
| Administrador autenticado | `POST/PUT/DELETE /cards`, rotas `/api/admin/users` |

As operações de conta em `/users/{id}` só aceitam o ID do próprio usuário; outro ID resulta em `403`. Decks são filtrados no backend pelo proprietário autenticado; um Deck alheio não é revelado e resulta em `404`. A política `AdminOnly` exige sessão e verifica `IsAdmin` no banco para operações administrativas.

## Códigos de resposta e erros

O backend usa `ApiExceptionMiddleware` para padronizar exceções de aplicação e falhas internas não tratadas. Ainda há respostas específicas dos controllers e validação automática do ASP.NET Core:

- Erros de aplicação usam `{"message":"..."}`; erros de regra de Deck podem incluir contadores adicionais.
- Falhas de validação do `[ApiController]` (incluindo campos de DTO inválidos ou JSON incompatível) usam o `ValidationProblemDetails` padrão do ASP.NET Core, com detalhes variáveis por campo.
- Respostas de autenticação/autorização produzidas pelo cookie e `NoContent()` não têm corpo. Alguns endpoints que ainda retornam `NotFound()` diretamente também não têm corpo; erros de recurso lançados pelos services passam pelo middleware e incluem `message`.
- Exceções não tratadas são registradas no log e respondem `500` com `{"message":"Ocorreu um erro interno."}`; stack trace e mensagem técnica não são enviados ao cliente.
- Os endpoints com política de rate limit retornam `429` sem corpo definido pela aplicação.

| Código | Uso observado |
|---|---|
| `200 OK` | Consulta ou alteração que retorna DTO/lista. |
| `201 Created` | Cadastro de usuário, criação de Deck ou criação de carta; retorna recurso e `Location` quando produzido por `CreatedAtAction`. |
| `202 Accepted` | Solicitação de recuperação de senha, sempre com mensagem genérica. |
| `204 No Content` | Logout, redefinição de senha, exclusões e inclusão/remoção de favorito, conforme rota. |
| `400 Bad Request` | Validação automática do modelo ou validação de negócio/formulário. O corpo pode ser `ValidationProblemDetails` ou `{"message":"..."}`. |
| `401 Unauthorized` | Sessão ausente/inválida ou credenciais/senha atual inválidas. Respostas manuais podem ter `message`; middleware de cookie pode responder sem corpo. |
| `403 Forbidden` | Conta sem permissão administrativa ou tentativa de acessar ID de outro usuário. Resposta de autorização normalmente sem corpo. |
| `404 Not Found` | Recurso não encontrado. Erros lançados pelos services usam `{"message":"..."}`; alguns endpoints ainda retornam status sem corpo. |
| `409 Conflict` | Duplicidade, limite de composição ou restrição relacional, conforme a operação. Os casos tratados incluem `message` e, para limites de Deck, contadores. |
| `413 Payload Too Large` | Requisição de manutenção de carta acima dos limites do host/formulário. A forma do corpo depende do ASP.NET Core. |
| `415 Unsupported Media Type` | Requisição de criação/edição de carta que não usa `multipart/form-data`. |
| `429 Too Many Requests` | Limite de autenticação: 10 solicitações por IP em janela de 10 minutos, sem fila. |
| `500 Internal Server Error` | Falha inesperada; o middleware registra o erro e responde `{"message":"Ocorreu um erro interno."}`. |

## Usuários e autenticação

### Cadastrar usuário

**Método e rota:** `POST /users`  
**Descrição:** cria uma conta.  
**Autenticação:** pública. **Permissões:** visitante.  
**Parâmetros de rota:** nenhum. **Query:** nenhum.  
**Headers:** `Content-Type: application/json`; limite de autenticação por IP.  
**Corpo:** JSON `RegisterRequest` (ver [DTOs](#dtos-e-estruturas-de-dados)).  
**Exemplo de corpo:** `{"name":"Jogador","email":"jogador@example.com","senha":"SenhaSegura1!"}`.
**Sucesso:** `201 Created`, `UserDto` e cabeçalho `Location` para `/users/{id}`. Não inicia sessão automaticamente.  
**Erros:** `400` validação do DTO ou política de senha; `409` nome/e-mail duplicado; `429` limite por IP; `500` falha inesperada de persistência, com mensagem genérica.

### Fazer login

**Método e rota:** `POST /users/login`  
**Descrição:** autentica por e-mail ou nome e cria sessão por cookie.  
**Autenticação:** pública. **Permissões:** visitante ou usuário cadastrado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum.  
**Headers:** `Content-Type: application/json`; limite de autenticação por IP.  
**Corpo:** `LoginRequest`.  
**Exemplo de corpo:** `{"emailOrName":"jogador@example.com","password":"SenhaSegura1!"}`.
**Sucesso:** `200 OK`, `UserDto` e `Set-Cookie: WebYugiAuth=...`.  
**Erros:** `400` validação do DTO; `401` credenciais inválidas, com `{"message":"Credenciais inválidas."}`; `429` limite por IP; `500` falha inesperada, com mensagem genérica.

### Solicitar recuperação de senha

**Método e rota:** `POST /users/forgot-password`  
**Descrição:** solicita envio de link de redefinição quando o envio de e-mail está configurado.  
**Autenticação:** pública. **Permissões:** visitante ou usuário.  
**Parâmetros de rota:** nenhum. **Query:** nenhum.  
**Headers:** `Content-Type: application/json`; limite de autenticação por IP.  
**Corpo:** `ForgotPasswordRequest`.  
**Exemplo de corpo:** `{"email":"jogador@example.com"}`.
**Sucesso:** `202 Accepted`, `{"message":"Se houver uma conta associada a esse e-mail, enviaremos instruções para redefinir a senha."}`. A resposta não revela se a conta existe.  
**Erros:** `400` validação do e-mail; `429` limite por IP; `500` falha inesperada de banco, com mensagem genérica. Falha de envio de e-mail é capturada, registrada no log e continua respondendo `202` com a mesma mensagem. Sem SMTP configurado, também responde `202`.

### Redefinir senha

**Método e rota:** `POST /users/reset-password`  
**Descrição:** valida token de uso único e troca a senha.  
**Autenticação:** pública, mediante token no corpo. **Permissões:** titular do token.  
**Parâmetros de rota:** nenhum. **Query:** nenhum.  
**Headers:** `Content-Type: application/json`; limite de autenticação por IP.  
**Corpo:** `ResetPasswordRequest`.  
**Exemplo de corpo:** `{"token":"TOKEN_DE_EXEMPLO","newPassword":"NovaSenhaSegura1!"}`.
**Sucesso:** `204 No Content`. O token expira em 20 minutos; o token é invalidado após o uso. A senha nova invalida sessões anteriores ao incrementar a versão da senha.  
**Erros:** `400` token inválido/expirado/usado ou senha fora da política; `429` limite por IP; `500` falha inesperada. Mensagem de token: `{"message":"Link de redefinição inválido ou expirado."}`.

### Encerrar sessão

**Método e rota:** `POST /users/logout`  
**Descrição:** encerra a sessão de cookie.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`.  
**Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `204 No Content`; o cookie de autenticação é encerrado.  
**Erros:** `401` sessão ausente ou inválida; `500` falha inesperada.

### Consultar a própria conta

**Método e rota:** `GET /users/me`  
**Descrição:** retorna os dados públicos da conta autenticada.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`.  
**Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `UserDto`.  
**Erros:** `401` sessão ausente/inválida ou identidade sem ID legível; `404` conta não encontrada, com `{"message":"Usuário não encontrado."}`; `500` falha inesperada.

### Atualizar a própria conta

**Método e rota:** `PUT /users/me`  
**Descrição:** atualiza nome/e-mail e, opcionalmente, a senha do usuário autenticado.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `UpdateProfileRequest`.  
**Exemplo de corpo:** `{"name":"Jogador Atualizado","email":"novo@example.com","senha":null,"senhaAtual":null}`. Para trocar a senha, informe `senha` e `senhaAtual`.
**Sucesso:** `200 OK`, `UserDto`; a sessão é renovada após a atualização.  
**Erros:** `400` nome/e-mail/senha inválidos; `401` sessão inválida ou senha atual incorreta; `404` usuário ausente; `409` nome/e-mail duplicado; `500` falha inesperada.

### Listar usuários do endpoint próprio

**Método e rota:** `GET /users`  
**Descrição:** retorna uma lista contendo somente o usuário autenticado; não é uma listagem administrativa.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`.  
**Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, array com um `UserDto` (ou array vazio se a conta não for encontrada).  
**Erros:** `401` sessão inválida; `500` falha inesperada.

### Consultar usuário por ID (própria conta)

**Método e rota:** `GET /users/{id}`  
**Descrição:** consulta a conta identificada, permitindo somente o ID do usuário autenticado.  
**Autenticação:** obrigatória. **Permissões:** o próprio usuário.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie `WebYugiAuth`.  
**Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `UserDto`.  
**Erros:** `401` sessão inválida; `403` ID não pertence ao usuário autenticado; `404` conta não encontrada, com mensagem; `500` falha inesperada.

### Atualizar usuário por ID (própria conta)

**Método e rota:** `PUT /users/{id}`  
**Descrição:** atualiza os dados da conta; o ID da rota deve ser o do usuário autenticado.  
**Autenticação:** obrigatória. **Permissões:** o próprio usuário.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `UpdateProfileRequest`.  
**Exemplo de corpo:** `{"name":"Jogador Atualizado","email":"novo@example.com","senha":null,"senhaAtual":null}`. Para trocar a senha, informe `senha` e `senhaAtual`.
**Sucesso:** `204 No Content`, sem corpo.  
**Erros:** `400` dados inválidos; `401` sessão inválida ou senha atual incorreta; `403` ID de outra conta; `404` conta ausente, com mensagem; `409` nome/e-mail duplicado; `500` falha inesperada.

### Excluir usuário por ID (própria conta)

**Método e rota:** `DELETE /users/{id}`  
**Descrição:** exclui a conta autenticada e seus dados dependentes conforme cascatas configuradas.  
**Autenticação:** obrigatória. **Permissões:** o próprio usuário.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie `WebYugiAuth`.  
**Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `204 No Content`.  
**Erros:** `401` sessão inválida; `403` ID de outra conta; `404` conta ausente, com mensagem; `409` a conta administrativa não pode se excluir por esta rota; `500` falha inesperada.

## Catálogo de cartas

### Listar e pesquisar cartas

**Método e rota:** `GET /cards`  
**Descrição:** retorna as cartas ordenadas por nome, aplicando conjuntamente os filtros informados.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** todos opcionais; `search` (texto no nome), `type`, `attribute`, `monsterRace`, `minAttack`, `maxAttack`, `minDefense`, `maxDefense`, `minLevel`, `maxLevel`, `archetype`, `rarity`, `description`. Os três parâmetros categóricos são enums; os seis limites são inteiros.  
**Headers:** cookie `WebYugiAuth`; `Accept: application/json`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, array de `CardDto`; lista vazia se não houver correspondências.  
**Erros:** `400` enum/parâmetro que não pode ser convertido; `401` sem sessão válida; `500` falha de consulta.

### Consultar carta por ID

**Método e rota:** `GET /cards/{id}`  
**Descrição:** retorna uma carta do catálogo.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie `WebYugiAuth`; `Accept: application/json`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `CardDto`.  
**Erros:** `401` sem sessão válida; `404 Not Found`, sem corpo, se não existir; `500` falha de consulta com mensagem genérica do middleware.

### Criar carta

**Método e rota:** `POST /cards`  
**Descrição:** cria carta no catálogo e, opcionalmente, envia sua imagem ao Cloudinary.
**Autenticação:** obrigatória. **Permissões:** somente administrador (`AdminOnly`).  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`; `Content-Type: multipart/form-data`.  
**Corpo:** campos `CardFormRequest` como formulário multipart (ver [DTOs](#dtos-e-estruturas-de-dados)); o arquivo é enviado no campo `image`. Requisição limitada a 6 MB; imagem até 5 MB.  
**Exemplo de corpo (`multipart/form-data`):** `name=Dragão de Exemplo`, `type=Monster`, `attribute=Light`, `monsterRace=Dragon`, `level=4`, `attack=1800`, `defense=1500`, `description=Descrição da carta`, `image=@dragao.jpg`.
**Sucesso:** `201 Created`, `CardDto` e `Location` para `/cards/{id}`.  
**Erros:** `400` validação, enum inválido ou imagem inválida; `401` não autenticado; `403` sem permissão administrativa; `413` requisição acima do limite; `415` media type incompatível; `500` falha inesperada ao persistir ou comunicar com o Cloudinary. Extensões permitidas para imagem: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`; o conteúdo também é validado como imagem.

### Atualizar carta

**Método e rota:** `PUT /cards/{id}`  
**Descrição:** substitui os campos do formulário da carta; se `image` for enviado, troca o arquivo associado. Sem `image`, mantém a imagem existente.  
**Autenticação:** obrigatória. **Permissões:** somente administrador (`AdminOnly`).  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie `WebYugiAuth`; `Content-Type: multipart/form-data`.  
**Corpo:** campos `CardFormRequest`. Limites iguais aos de criação.  
**Exemplo de corpo (`multipart/form-data`):** `name=Dragão Atualizado`, `type=Monster`, `description=Descrição atualizada`; opcionalmente, `image=@dragao.jpg` para substituir a imagem.
**Sucesso:** `200 OK`, `CardDto`.  
**Erros:** `400` validação, enum inválido ou imagem inválida; `401`; `403`; `404` carta inexistente, com mensagem; `413`; `415`; `500` falha inesperada ao persistir ou comunicar com o Cloudinary.

### Excluir carta

**Método e rota:** `DELETE /cards/{id}`  
**Descrição:** exclui uma carta do catálogo e solicita a remoção de sua imagem gerenciada no Cloudinary. Imagens locais legadas não são removidas por essa integração.
**Autenticação:** obrigatória. **Permissões:** somente administrador (`AdminOnly`).  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie `WebYugiAuth`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `204 No Content`.  
**Erros:** `401`; `403`; `404` carta inexistente, com mensagem; `409` falha relacional ao excluir, com `{"message":"A carta não pode ser excluída porque está sendo usada em um deck."}`; `500` outra falha inesperada.

## Decks

Todas as rotas deste grupo exigem cookie autenticado e operam somente sobre Decks do proprietário atual.

### Listar Decks próprios

**Método e rota:** `GET /decks`  
**Descrição:** lista os Decks do usuário autenticado em ordem crescente de nome.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, array de `DeckDto`; pode ser vazio.  
**Erros:** `401`; `500` falha de consulta.

### Consultar Deck próprio

**Método e rota:** `GET /decks/{id}`  
**Descrição:** consulta um Deck e suas cartas, desde que pertença ao usuário autenticado.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `DeckDto`.  
**Erros:** `401`; `404` Deck inexistente ou pertencente a outro usuário, com `{"message":"Deck não encontrado."}`; `500` falha de consulta.

### Criar Deck

**Método e rota:** `POST /decks`  
**Descrição:** cria um Deck vazio para o usuário autenticado.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `CreateDeckRequest` com `name`.  
**Exemplo de corpo:** `{"name":"Dragões"}`.
**Sucesso:** `201 Created`, `DeckDto` vazio e `Location` para `/decks/{id}`.  
**Erros:** `400` validação do nome; `401`; `500` falha de persistência.

### Renomear Deck

**Método e rota:** `PUT /decks/{id}`  
**Descrição:** altera o nome de um Deck próprio.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `UpdateDeckRequest` com `name`.  
**Exemplo de corpo:** `{"name":"Dragões de Luz"}`.
**Sucesso:** `200 OK`, `DeckDto` atualizado.  
**Erros:** `400` nome inválido; `401`; `404` Deck inexistente ou alheio, com mensagem; `500` falha de persistência.

### Excluir Deck

**Método e rota:** `DELETE /decks/{id}?confirmed=true`  
**Descrição:** exclui um Deck próprio.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** `confirmed` (`boolean`, obrigatório e deve ser `true`). **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Confirmação:** o cliente deve solicitar confirmação explícita ao usuário e enviar `confirmed=true`. Sem confirmação, a API responde `400 Bad Request` e não exclui o Deck.  
**Sucesso:** `204 No Content`.  
**Erros:** `400` confirmação ausente ou falsa; `401`; `404` Deck inexistente ou alheio, com mensagem; `500` falha de persistência.

### Adicionar carta ao Deck

**Método e rota:** `PATCH /decks/{deckId}/cards/{cardId}`  
**Descrição:** adiciona a quantidade solicitada de uma carta ao Main Deck; se a carta ainda não estiver no Deck, cria a associação.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `deckId` e `cardId` (`integer`, obrigatórios). **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `AddDeckCardRequest`, opcional; sem corpo ou sem campos, usa `quantity: 1`.  
**Exemplo de corpo:** `{"quantity":2}`. Omitir o corpo equivale a adicionar uma cópia.
**Sucesso:** `200 OK`, `DeckDto` atualizado.  
**Erros:** `400` quantidade inválida ou erro de model binding; `401`; `404` Deck não próprio/inexistente ou carta inexistente, com mensagem; `409` total acima de 60 ou cópias acima da política, com mensagem e contadores; `500` falha inesperada.

### Definir quantidade de uma carta no Deck

**Método e rota:** `PUT /decks/{deckId}/cards/{cardId}`  
**Descrição:** define a quantidade da carta no Main Deck.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `deckId` e `cardId` (`integer`, obrigatórios). **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `UpdateDeckCardQuantityRequest`; `quantity` deve ser de 1 a 3.  
**Exemplo de corpo:** `{"quantity":3}`.
**Sucesso:** `200 OK`, `DeckDto` atualizado.  
**Erros:** `400` quantidade inválida; `401`; `404` Deck inexistente/alheio ou carta ausente; `409` total acima de 60 ou cópias acima da política, com mensagem e contadores; `500` falha inesperada.

### Remover carta do Deck

**Método e rota:** `DELETE /decks/{deckId}/cards/{cardId}`  
**Descrição:** remove a carta do Main Deck.  
**Autenticação:** obrigatória. **Permissões:** proprietário autenticado.  
**Parâmetros de rota:** `deckId` e `cardId` (`integer`, obrigatórios). **Query:** nenhum. **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `DeckDto` atualizado.  
**Erros:** `401`; `404` Deck inexistente/alheio ou carta ausente, com mensagem; `500` falha inesperada.

O Deck contém somente cartas do Main Deck, sem atributo de seção. A API permite montar Deck até 60 cartas; `IsValid` é calculado como total entre 40 e 60. A política padrão permite até três cópias por carta.

## Favoritos

Todas as rotas exigem sessão autenticada e operam sobre os favoritos do usuário atual.

### Listar favoritos

**Método e rota:** `GET /favorites`  
**Descrição:** lista as cartas favoritas do usuário, ordenadas por nome.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** nenhum. **Query:** nenhum. **Headers:** cookie `WebYugiAuth`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, array de `CardDto`; pode ser vazio.  
**Erros:** `401`; `500` falha de consulta.

### Adicionar favorito

**Método e rota:** `POST /favorites/{cardId}`  
**Descrição:** adiciona uma carta existente aos favoritos; repetição da mesma operação não duplica a associação.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** `cardId` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `204 No Content`, inclusive se a carta já for favorita.  
**Erros:** `401`; `404` carta inexistente, com `{"message":"A carta não existe no catálogo."}`; `500` falha de persistência.

### Remover favorito

**Método e rota:** `DELETE /favorites/{cardId}`  
**Descrição:** remove a carta dos favoritos se a associação existir.  
**Autenticação:** obrigatória. **Permissões:** usuário autenticado.  
**Parâmetros de rota:** `cardId` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `204 No Content`, mesmo se a carta não estiver favoritada.  
**Erros:** `401`; `500` falha de persistência.

## Administração de usuários

Todas as rotas exigem cookie autenticado e a política `AdminOnly`.

### Listar e pesquisar usuários

**Método e rota:** `GET /api/admin/users`  
**Descrição:** lista usuários; o filtro pesquisa trechos do nome ou e-mail.  
**Autenticação:** obrigatória. **Permissões:** administrador.  
**Parâmetros de rota:** nenhum. **Query:** `search` (`string`, opcional). **Headers:** cookie `WebYugiAuth`. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, array ordenado por nome de `UserDto`; sem paginação.  
**Erros:** `401` sessão ausente; `403` usuário não administrador; `500` falha de consulta.

### Consultar usuário administrativo por ID

**Método e rota:** `GET /api/admin/users/{id}`  
**Descrição:** consulta um usuário por ID.  
**Autenticação:** obrigatória. **Permissões:** administrador.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie. **Corpo:** nenhum. **Exemplo de corpo:** *(sem corpo)*.
**Sucesso:** `200 OK`, `UserDto`.  
**Erros:** `401`; `403`; `404` usuário inexistente, com mensagem; `500` falha de consulta.

### Atualizar dados cadastrais de usuário

**Método e rota:** `PUT /api/admin/users/{id}`  
**Descrição:** altera nome e e-mail; não altera senha, privilégio administrativo ou outros campos.  
**Autenticação:** obrigatória. **Permissões:** administrador.  
**Parâmetros de rota:** `id` (`integer`, obrigatório). **Query:** nenhum. **Headers:** cookie e `Content-Type: application/json`.  
**Corpo:** `UpdateUserRequest` com `name` e `email`.  
**Exemplo de corpo:** `{"name":"Jogador Atualizado","email":"novo@example.com"}`.
**Sucesso:** `200 OK`, `UserDto` atualizado.  
**Erros:** `400` nome/e-mail inválidos; `401`; `403`; `404` usuário inexistente; `409` nome/e-mail duplicado; `500` falha inesperada.

## DTOs e estruturas de dados

Os DTOs abaixo são as estruturas expostas em corpos HTTP. As propriedades JSON são camelCase. `Required` e demais restrições descrevem atributos e validações executados no código; regras de negócio adicionais estão anotadas separadamente.

### DTOs de entrada JSON

| DTO | Campos e restrições |
|---|---|
| `LoginRequest` | `emailOrName` (string, obrigatório, 1–254); `password` (string, obrigatório, 1–128). |
| `RegisterRequest` | `name` (string, obrigatório, 3–100); `email` (string, obrigatório, e-mail válido, até 254); `senha` (string, obrigatório, 8–128 e deve passar pela política de senha). |
| `ForgotPasswordRequest` | `email` (string, obrigatório, e-mail válido, até 254). |
| `ResetPasswordRequest` | `token` (string, obrigatório, 20–200); `newPassword` (string, obrigatório, 8–128 e deve passar pela política de senha). |
| `UpdateProfileRequest` | Record com `name` e `email` (string); `senha` (string opcional) e `senhaAtual` (string opcional na estrutura; exigida quando `senha` não vazia). A ação valida nome de 3–100, e-mail válido até 254 e unicidade. |
| `UpdateUserRequest` | Record administrativo com `name` e `email` (string). Valida nome de 3–100, e-mail válido até 254 e unicidade. |
| `CreateDeckRequest` / `UpdateDeckRequest` | `name` (string, obrigatório, 1–150). Espaços externos são removidos; nome vazio após trim é recusado. |
| `AddDeckCardRequest` | `quantity` (integer, opcional, padrão 1, intervalo 1–3). |
| `UpdateDeckCardQuantityRequest` | `quantity` (integer, obrigatório, intervalo 1–3). |

**Política de senha:** 8–128 caracteres, pelo menos uma letra maiúscula, uma minúscula, um dígito e um símbolo/pontuação. O conteúdo não pode conter, após normalização alfanumérica, termos de conta com pelo menos quatro caracteres (nome e parte local do e-mail). Login valida credenciais existentes; a política forte é aplicada nos fluxos de cadastro, troca e redefinição.

### Formulário de cartas (`multipart/form-data`)

| Campo | Tipo | Obrigatório | Restrições implementadas |
|---|---|---:|---|
| `name` | string | Sim | Máximo 200; o valor é removido de espaços externos. |
| `type` | enum `CardType` | Sim | `Monster`, `Spell` ou `Trap`. Embora tenha `[Required]`, é enum não anulável e pode assumir o valor padrão `Monster` quando omitido; o controller rejeita valores fora do enum. |
| `attribute` | enum `CardAttribute` | Não | `Dark`, `Light`, `Earth`, `Water`, `Fire`, `Wind`, `Divine`. |
| `monsterRace` | enum `MonsterRace` | Não | `Aqua`, `Beast`, `BeastWarrior`, `CreatorGod`, `Cyberse`, `Dinosaur`, `DivineBeast`, `Dragon`, `Fairy`, `Fiend`, `Fish`, `Illusion`, `Insect`, `Machine`, `Plant`, `Psychic`, `Pyro`, `Reptile`, `Rock`, `SeaSerpent`, `Spellcaster`, `Thunder`, `Warrior`, `WingedBeast`, `Wyrm`, `Zombie`. |
| `level` | integer | Não | De 0 a 13. |
| `attack` | integer | Não | Sem intervalo adicional no request. |
| `defense` | integer | Não | Sem intervalo adicional no request. |
| `description` | string | Sim | Obrigatória; sem limite máximo adicional no DTO. |
| `archetype` | string | Não | Máximo 100; vazio vira `null`. |
| `rarity` | string | Não | Máximo 50; vazio vira `null`. |
| `image` | arquivo | Não | JPG/JPEG/PNG/WEBP/GIF, até 5 MB e deve ser reconhecido como imagem válida. |

O limite de corpo/formulário é 6 MB. `type`, `attribute` e `monsterRace` também passam por verificação de valores enum válidos no controller. Para `type`, um campo omitido pode vincular ao valor padrão do enum (`Monster`), apesar do atributo `[Required]`.

### DTOs de saída

#### `UserDto`

Campos: `id` (integer), `name` (string), `email` (string), `dataCadastro` (date-time), `isAdmin` (boolean), `mustChangePassword` (boolean). Credenciais, hashes e tokens não são expostos.

```json
{
  "id": 12,
  "name": "Jogador",
  "email": "jogador@example.com",
  "dataCadastro": "2026-11-29T12:00:00Z",
  "isAdmin": false,
  "mustChangePassword": false
}
```

#### `CardDto`

Campos: `id`, `name`, `type`, `attribute`, `monsterRace`, `level`, `attack`, `defense`, `description`, `imageUrl`, `archetype`, `rarity`. IDs/estatísticas numéricas são inteiros; `type` é `CardType`; atributos opcionais podem ser `null`.

```json
{
  "id": 25,
  "name": "Dragão de Exemplo",
  "type": "Monster",
  "attribute": "Light",
  "monsterRace": "Dragon",
  "level": 4,
  "attack": 1800,
  "defense": 1500,
  "description": "Descrição da carta.",
  "imageUrl": null,
  "archetype": null,
  "rarity": null
}
```

#### `DeckDto` e `DeckCardDto`

`DeckDto`: `id`, `name`, `createdAt`, `cardCount`, `minimumCardCount`, `maximumCardCount`, `isValid`, `cards`. `DeckCardDto`: `cardId`, `name`, `imageUrl`, `quantity`.

```json
{
  "id": 7,
  "name": "Dragões",
  "createdAt": "2026-11-29T12:00:00Z",
  "cardCount": 1,
  "minimumCardCount": 40,
  "maximumCardCount": 60,
  "isValid": false,
  "cards": [
    { "cardId": 25, "name": "Dragão de Exemplo", "imageUrl": null, "quantity": 1 }
  ]
}
```

#### Respostas de erro observadas

Exemplo de erro escrito por controller:

```json
{ "message": "Deck não encontrado." }
```

Falha de validação automática usa o formato `ValidationProblemDetails`, que contém `type`, `title`, `status`, `errors` e normalmente `traceId`; campos e mensagens dependem da requisição. Outros status podem não ter corpo. Não existe DTO geral de erro.

### Entidades internas

Entidades são usadas pelo EF Core e não são retornadas diretamente pelos endpoints. As respostas usam os DTOs acima.

| Entidade | Campos/relações relevantes observados |
|---|---|
| `Users` | `Id`, `Name`, `Email`, nomes/e-mails normalizados, `Senha`, `SenhaHashed`, `PasswordVersion`, `IsAdmin`, `MustChangePassword`, `DataCadastro`; possui Decks, favoritos e tokens de redefinição. |
| `Card` | `Id`, `Name`, `Type`, `Attribute`, `MonsterRace`, `Level`, `Attack`, `Defense`, `Description`, `ImageUrl`, `Archetype`, `Rarity`; relaciona-se a Decks via `DeckCard` e a usuários via favoritos. |
| `Deck` | `Id`, `UserId`, `Name`, `Description`, `CreatedAt`; pertence a `Users` e possui associações `DeckCard`. |
| `DeckCard` | `Id`, `DeckId`, `CardId`, `Quantity`; associa Deck e carta. A unicidade é por Deck/carta. |
| `UserFavoriteCard` | Associação com chave composta `UserId`/`CardId`. |
| `PasswordResetToken` | `Id` (`long`), `UserId`, `TokenHash`, `ExpiresAt`, `UsedAt`; pertence a um usuário. O token bruto não é persistido nem retornado por um endpoint de consulta. |

## Exemplos cURL

Os exemplos usam a origem HTTPS local do perfil de desenvolvimento. Substitua-a pela origem do backend no seu ambiente. Não inclua credenciais reais em arquivos versionados ou no histórico do terminal.

```bash
BASE_URL="https://localhost:7146"

# Login e armazenamento do cookie de sessão
curl -i -c cookies.txt -X POST "$BASE_URL/users/login" \
  -H "Content-Type: application/json" \
  -d '{"emailOrName":"jogador@example.com","password":"SENHA_DE_EXEMPLO"}'

# Consulta dos Decks da sessão salva
curl -i -b cookies.txt "$BASE_URL/decks" \
  -H "Accept: application/json"

# Consulta autenticada do catálogo com filtros
curl -i -b cookies.txt "$BASE_URL/cards?search=dragao&type=Monster&minLevel=4" \
  -H "Accept: application/json"

# Cadastro administrativo de carta com imagem
curl -i -b cookies.txt -X POST "$BASE_URL/cards" \
  -F "name=Carta de Exemplo" \
  -F "type=Monster" \
  -F "description=Descrição de exemplo" \
  -F "image=@carta.jpg"
```

## Rotas auxiliares fora dos controllers

- **Verificação da API e do banco:** `GET /health` é pública e não exige cookie. Não recebe parâmetros nem corpo; executa `SELECT 1` no PostgreSQL. Quando a consulta funciona, responde `200 OK` com `{"status":"ok","message":"API OK · Banco OK"}`. Se a consulta falhar ou retornar um valor inesperado, responde `503 Service Unavailable` com `{"status":"error","message":"Banco indisponível"}`. Essa rota é mapeada diretamente no `Program.cs`, fora dos controllers.
- **Imagens legadas:** `GET /uploads/cartas/{arquivo}` continua sendo servido por arquivos estáticos locais para preservar URLs antigas. Novos uploads usam URLs do Cloudinary e não são servidos por essa rota. Essa rota auxiliar não é uma ação de controller.
- **Swagger:** `/swagger` e o documento OpenAPI padrão `/swagger/v1/swagger.json` são disponibilizados somente em Development. Não são endpoints de negócio.

## Cobertura e limitações

Foram identificadas **30 operações HTTP de controller**: 11 de usuários e autenticação, 5 de cartas, 8 de Decks, 3 de favoritos e 3 de administração de usuários. A rota `/health`, os arquivos estáticos e o Swagger são auxiliares e não integram essa contagem.

Não há versionamento nem paginação na API. A validação automática do `[ApiController]` ainda usa `ValidationProblemDetails`; erros de aplicação e falhas inesperadas são tratados por `ApiExceptionMiddleware`. As respostas `413`/`415` e algumas falhas produzidas pelo host dependem do ASP.NET Core.
