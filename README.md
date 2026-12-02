# Yu-Gi-Oh! Deck Builder (WebYugi)

Aplicação web para consultar cartas e criar, organizar e validar Decks pessoais. Cada Deck é privado e pertence a um usuário. O sistema contempla somente o Main Deck; não inclui duelos nem compartilhamento.

## Aplicações publicadas

- **Backend (Render):** [https://web-yugi.onrender.com](https://web-yugi.onrender.com)
- **Frontend (Vercel):** [https://web-yugi-1a76uyxnw-lucas-7298.vercel.app/](https://web-yugi-1a76uyxnw-lucas-7298.vercel.app/)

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

A senha configurada no `.env` é usada quando a conta administrativa é criada pela primeira vez. Alterar essa variável depois não troca a senha de uma conta que já existe. Usuários, cartas e Decks ficam no PostgreSQL. Para enviar imagens de cartas, conecte o backend ao Cloudinary conforme os passos abaixo.

## Conectar o Cloudinary para imagens

O Cloudinary armazena as imagens enviadas pelo painel administrativo. O backend envia o arquivo ao serviço e salva no PostgreSQL a URL segura retornada. Essa configuração é opcional para iniciar e usar o restante do sistema, mas necessária para fazer upload de imagens.

1. Crie uma conta no [Cloudinary](https://cloudinary.com/) ou entre na sua conta.
2. No Dashboard, copie o **Cloud name**. Abra **Settings > API Keys** para copiar a **API Key** e revelar/copiar a **API Secret**.
3. Abra `back/WebYugi/.env` e preencha as três variáveis abaixo com os valores da sua conta:

   ```dotenv
   CLOUDINARY_CLOUD_NAME=seu_cloud_name
   CLOUDINARY_API_KEY=sua_api_key
   CLOUDINARY_API_SECRET=seu_api_secret
   ```

   O arquivo já contém essas chaves como modelo. Substitua os valores de exemplo; não coloque aspas extras e não use prefixo `VITE_`.

4. Salve o arquivo e reinicie o backend para ele carregar as credenciais.
5. Entre na aplicação com a conta administradora, abra a área de cartas e envie uma imagem ao criar ou editar uma carta. O arquivo deve ser JPG, JPEG, PNG, WEBP ou GIF e ter até 5 MB.

O **Cloud name** identifica sua conta; a **API Key** e a **API Secret** autorizam o backend a enviar e excluir imagens. Mantenha a API Secret somente em `back/WebYugi/.env` no desenvolvimento local e nos segredos do serviço de backend em produção. Nunca a coloque no frontend nem a envie ao Git. Se as credenciais não estiverem configuradas, a API ainda inicia, mas o upload retorna erro de configuração.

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
