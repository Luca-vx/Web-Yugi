# Yu-Gi-Oh! Deck Builder (WebYugi)

Aplicação web para consultar cartas e criar, organizar e validar Decks pessoais. Cada Deck é privado e pertence a um usuário. O sistema contempla somente o Main Deck; não inclui duelos nem compartilhamento.

## O que é necessário

- Git.
- .NET SDK 10.
- Node.js 20.19+ ou 22.12+ e npm.
- PostgreSQL instalado ou um banco PostgreSQL hospedado.
- Ferramenta EF Core CLI 10.0.12 para preparar o banco.

## Preparar para a primeira execução

### 1. Baixe o projeto

```powershell
git clone https://github.com/Luca-vx/Web-Yugi.git
cd Web-Yugi
```

### 2. Crie um banco PostgreSQL

Crie um banco chamado `cartas` em uma ferramenta PostgreSQL, por exemplo pgAdmin. Você também pode usar um banco hospedado. O banco precisa existir antes de iniciar a aplicação.

### 3. Configure o arquivo `.env`

Na raiz do projeto, copie o exemplo:

```powershell
Copy-Item back/WebYugi/.env.example back/WebYugi/.env
```

Abra `back/WebYugi/.env` e substitua os valores de exemplo da conexão e de `ADMIN_INITIAL_PASSWORD` pelos seus. Para um banco hospedado, use `DATABASE_URL` no lugar de `ConnectionStrings__DefaultConnection`. O nome e o e-mail do administrador são opcionais; sem eles, são usados `admin` e `admin@gmail.com`.

A senha do administrador é obrigatória e deve ter de 8 a 128 caracteres, incluindo letra maiúscula, minúscula, número e símbolo. O `.env.example` é apenas um modelo; guarde os valores reais em `.env`, que é ignorado pelo Git. Não compartilhe nem envie esse arquivo ao repositório.

### 4. Prepare o banco

Instale a ferramenta de migrations, caso ainda não esteja disponível:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.12
```

Depois, restaure o backend e crie as tabelas no banco configurado:

```powershell
dotnet restore back/WebYugi/WebYugi.csproj
dotnet ef database update --project back/WebYugi/WebYugi.csproj --startup-project back/WebYugi/WebYugi.csproj
```

As migrations não são executadas automaticamente. Se já houver dados no banco, faça backup antes de aplicar atualizações. Não use o script de banco vazio sobre um banco existente.

## Iniciar a aplicação

Mantenha o backend e o frontend rodando em terminais separados.

### Backend

Na raiz do projeto:

```powershell
dotnet run --project back/WebYugi/WebYugi.csproj --launch-profile https
```

A API fica disponível em `https://localhost:7146` e `http://localhost:5292`. O Swagger de desenvolvimento fica em <https://localhost:7146/swagger>. Se o certificado local do .NET não for confiável, execute:

```powershell
dotnet dev-certs https --trust
```

### Frontend

Abra outro terminal, entre na pasta `front` e inicie o Vite:

```powershell
cd front
npm ci
npm run dev
```

Acesse <http://localhost:5173>. O Vite encaminha as chamadas à API em `https://localhost:7146` por padrão. Caso use o perfil HTTP do backend, crie `front/.env.local` com `WEBYUGI_API_TARGET=http://localhost:5292` e reinicie o Vite.

Para encerrar os servidores, use `Ctrl+C` em cada terminal.

## Primeiro acesso

- Entre como administrador usando o e-mail configurado (padrão: `admin@gmail.com`) e a senha de `ADMIN_INITIAL_PASSWORD`.
- Cadastre cartas pela área administrativa. O projeto não inclui um catálogo inicial.
- Crie uma conta de jogador para testar a montagem dos Decks.

A senha configurada no `.env` é usada quando a conta administrativa é criada pela primeira vez. Alterar essa variável depois não troca a senha de uma conta que já existe. Usuários, cartas e Decks ficam no PostgreSQL; imagens enviadas por administradores são armazenadas no Cloudinary, e a URL segura retornada pelo serviço fica no cadastro da carta. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e `CLOUDINARY_API_SECRET` em `back/WebYugi/.env` (local) e nas variáveis do serviço de backend (produção). Sem essas credenciais, o backend inicia normalmente, mas o upload de imagens não funciona. As credenciais nunca devem ser publicadas nem configuradas no frontend.

## Testes e build

Na raiz do projeto, os testes do backend podem ser executados com:

```powershell
dotnet test back/WebYugi.Tests/WebYugi.Tests.csproj
```

Para testar e gerar o build do frontend:

```powershell
cd front
npm test
npm run build
```

## Problemas comuns

- **API não inicia:** confira se o PostgreSQL está rodando, se o `.env` aponta para o banco correto e se as migrations foram aplicadas.
- **Erro de senha do administrador:** defina `ADMIN_INITIAL_PASSWORD` no `.env` e confira os requisitos de complexidade acima.
- **Frontend não conecta à API:** inicie o backend e confira o endereço configurado em `WEBYUGI_API_TARGET` (o padrão é HTTPS na porta `7146`).
- **Certificado HTTPS inválido:** execute `dotnet dev-certs https --trust` ou use o perfil HTTP e ajuste `front/.env.local`.
- **Catálogo vazio:** cadastre cartas no painel administrativo; não há carga automática de cartas.
- **Porta ocupada:** backend usa `7146` (HTTPS) e `5292` (HTTP); frontend usa `5173`.

## Documentação

- [README do backend](back/README.md) e [README do frontend](front/README.md)
- [Documentação do projeto](docs/README.md)
- [Contrato da API](docs/API.md)
- [Arquitetura C4](docs/ARQUITETURA-C4.md)
- [Regras de desenvolvimento](CODEX.md)
