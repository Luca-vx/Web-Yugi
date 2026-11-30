# Documentação do Yu-Gi-Oh! Deck Builder

Este documento reúne o escopo prioritário do protótipo, a stack observada na implementação, histórias de usuário gerais e decisões arquiteturais. Recomendações e propostas mantêm seus status identificados e não devem ser interpretadas como decisões aprovadas ou funcionalidades concluídas.

## Sumário

- [Escopo prioritário do protótipo](#escopo-prioritário-do-protótipo)
- [Stack utilizada no projeto](#stack-utilizada-no-projeto)
- [ADR-001 — Escopo do produto sem duelos](#adr-001--escopo-do-produto-sem-duelos)
- [ADR-002 — Sem compartilhamento de Deck](#adr-002--sem-compartilhamento-de-deck)
- [ADR-003 — MVP Funcional / Vertical Slice](#adr-003--mvp-funcional--vertical-slice)
- [ADR-004 — Monólito MVC em camadas](#adr-004--monólito-mvc-em-camadas)
- [ADR-005 — Web Client + Backend REST + PostgreSQL](#adr-005--web-client--backend-rest--postgresql)
- [Histórias de Usuário Gerais](#histórias-de-usuário-gerais)
- [Arquitetura C4 e Modelo Conceitual](#arquitetura-c4-e-modelo-conceitual)
- [Contrato da API](#contrato-da-api)

## Escopo prioritário do protótipo

O protótipo tem como objetivo demonstrar a jornada principal do jogador: criar uma conta, entrar na aplicação, encontrar cartas e montar um Deck que possa ser validado e recuperado posteriormente. A seleção abaixo organiza histórias já existentes em cinco frentes prioritárias para o fluxo de ponta a ponta recomendado pela ADR-003. Ela não substitui nem altera as prioridades registradas no backlog.

| Frente prioritária | Histórias existentes relacionadas | Resultado esperado no protótipo |
|---|---|---|
| Cadastro e acesso à conta | US-001 e US-002 (Crítica) | O visitante cria uma conta e o usuário cadastrado entra para acessar os recursos pessoais. |
| Consulta e pesquisa do catálogo | US-007 e US-009 (Crítica) | O jogador consulta o catálogo e localiza cartas pelos critérios de pesquisa implementados. |
| Criação e organização de Deck | US-012 e US-013 (Crítica) | O jogador cria um Deck próprio e organiza sua lista de cartas. |
| Composição e validação | US-014 (Crítica) e US-021 (Média) | O jogador gerencia cartas no Main Deck e pode consultar a validação da composição. A prioridade original de US-021 permanece Média. |
| Salvamento e recuperação dos Decks | US-017 e US-018 (Crítica) | O jogador salva seus Decks e volta a consultá-los. |

O escopo do produto permanece centrado na construção, organização e validação de Decks. Conforme as ADRs aceitas, os Decks são privados e acessíveis por seus proprietários; duelos e compartilhamento de Decks não fazem parte do produto. A tabela destaca um recorte prioritário para o protótipo, sem declarar que todos esses fluxos estão concluídos na implementação atual.

## Stack utilizada no projeto

A implementação atual combina uma aplicação Web em React com uma API REST em ASP.NET Core e persistência relacional em PostgreSQL. Essa composição acompanha a separação entre cliente Web, backend e banco de dados descrita na ADR-005, cujo status permanece **Proposto**.

- **Frontend:** React 19 e TypeScript, com Vite para desenvolvimento e build. O cliente é uma SPA e consome a API HTTP; o projeto também utiliza React Router para navegação.
- **Backend:** C# no .NET 10, com ASP.NET Core MVC Web API. O backend expõe endpoints REST e usa JSON nas operações que recebem ou retornam dados estruturados.
- **Persistência:** PostgreSQL, acessado pelo Entity Framework Core 10 com o provedor Npgsql.

Os itens acima descrevem tecnologias encontradas na implementação atual. A definição formal entre SPA e Views renderizadas no servidor continua pendente na ADR-005; a presença da SPA React no código não altera o status dessa decisão.

## ADR-001 — Escopo do produto sem duelos

- **Status:** Aceito.
- **Contexto:** O produto precisa ter um escopo delimitado para orientar suas funcionalidades e evitar que a construção e organização de Decks dependa de um sistema de partidas.
- **Decisão:** A aplicação é voltada exclusivamente à construção, organização e validação de Decks. Não contempla duelos, salas, matchmaking, turnos, fases, Chain, LP (Life Points) ou sincronização de partidas.
- **Justificativa:** A retirada das partidas reduz complexidade, custo e risco e elimina a necessidade de WebSocket ou de um motor de execução de partidas, mantendo o foco na construção e validação de Decks.
- **Consequências:** O sistema não precisa de WebSocket nem de motor de execução de partidas. Usuários não poderão iniciar ou acompanhar partidas dentro da aplicação; funcionalidades de duelo exigiriam uma decisão de escopo posterior.

## ADR-002 — Sem compartilhamento de Deck

- **Status:** Aceito.
- **Contexto:** É necessário definir quem pode consultar e reutilizar os Decks cadastrados na aplicação.
- **Decisão:** Os Decks são privados e acessíveis somente pelos respectivos proprietários. Não haverá compartilhamento público, compartilhamento entre amigos nem cópia de Decks de terceiros.
- **Justificativa:** Restringir o acesso ao proprietário mantém a gestão de Decks associada à conta que os criou e evita a necessidade de fluxos de publicação, permissões entre usuários ou cópia de conteúdo alheio.
- **Consequências:** As consultas e operações sobre Decks devem respeitar a propriedade do usuário autenticado. A aplicação não oferecerá descoberta ou colaboração sobre Decks de outras contas. A documentação técnica existente descreve as rotas de Deck como restritas aos dados da conta autenticada.

## ADR-003 — MVP Funcional / Vertical Slice

- **Status:** Recomendado.
- **Contexto:** Um MVP que apresenta apenas partes isoladas do sistema não demonstra o fluxo completo de uso nem a integração entre interface, API e persistência.
- **Decisão:** Recomenda-se desenvolver um fluxo funcional de ponta a ponta que contemple cadastro e login, consulta ao catálogo, criação de Deck, inclusão de cartas, validação e salvamento persistente.
- **Justificativa:** A jornada integrada permite demonstrar o valor real do produto e fornece uma base testável, incluindo persistência e validação reais.
- **Consequências:** A entrega exige mais esforço inicial do que um mockup. A auditoria técnica registra cadastro/login, catálogo e montagem/salvamento de Decks no sistema atual, mas aponta diferenças e fluxos incompletos na interface; portanto, isso não comprova que todo o vertical slice recomendado esteja concluído.

## ADR-004 — Monólito MVC em camadas

- **Status:** Recomendado / escolha de trabalho.
- **Contexto:** O projeto tem equipe e escopo de MVP, domínio de complexidade moderada e não apresenta necessidade de processamento distribuído. É preciso definir uma organização que permita desenvolver e implantar o backend sem introduzir separações desnecessárias.
- **Decisão:** Recomenda-se organizar o backend como um monólito MVC em camadas, separando Controllers, Services, Models/Domain, Repositories e DTOs, com separação adicional por módulos funcionais.
- **Justificativa:** Um único backend organizado por módulos facilita o desenvolvimento e a implantação do MVP. Controllers finos e limites claros entre módulos ajudam a evitar acoplamento.
- **Consequências:** A estrutura exige manter Controllers finos e limites de módulo para evitar acoplamento. O status continua sendo recomendação/escolha de trabalho. A implementação atual organiza os módulos de conta, cartas, Decks, favoritos e administração em Controllers, Services e Repositories; os serviços de infraestrutura e inicialização também acessam o `AppDbContext` quando necessário.

## ADR-005 — Web Client + Backend REST + PostgreSQL

- **Status:** Proposto.
- **Contexto:** O sistema precisa separar a interface apresentada ao usuário, a exposição das operações de negócio e a persistência dos dados estruturados.
- **Decisão:** Propõe-se uma arquitetura composta por:
  - Aplicação Web responsável pela interface do usuário.
  - Backend MVC expondo uma API REST, com comunicação JSON via HTTPS.
  - PostgreSQL para persistência dos dados estruturados.

  A definição entre uma SPA e Views renderizadas no servidor permanece pendente nesta proposta, pois não foi localizada uma decisão arquitetural posterior que a encerre. O código e a documentação atuais descrevem um frontend React em SPA; isso registra a implementação observada, sem alterar o status proposto da ADR nem resolver formalmente a pendência.
- **Justificativa:** O Container Diagram propõe uma aplicação web separada do backend e da persistência relacional. Essa separação de apresentação e API facilita a evolução do sistema.
- **Consequências:** A aplicação Web comunica-se com o backend por REST/JSON sobre HTTPS e o backend consulta e persiste dados no PostgreSQL. Deve-se confirmar se a aplicação Web será SPA ou Views renderizadas no servidor, pois essa escolha afeta o desenho MVC. A documentação e o código atuais registram uma SPA React implementada, mas isso não substitui a decisão formal ainda proposta.

## Histórias de Usuário Gerais

Estas histórias expressam atributos de qualidade associados às funcionalidades descritas em [Histórias de Usuário](Historias-Usuarios.md). Elas não criam funcionalidades independentes nem substituem as histórias funcionais do backlog.

### HU-GERAL-01 — Usabilidade na montagem do Deck

**História:** Como jogador, eu quero montar meu Deck de forma clara e intuitiva para que eu consiga encontrar e organizar cartas sem dificuldades.

**Requisito não funcional relacionado:** RNF02 — Usabilidade e acessibilidade.

**Relação com o backlog existente:** pesquisa e filtros de cartas (US-009 e US-010), criação e organização do Deck (US-012 e US-013), gerenciamento das seções (US-014 a US-016) e validação (US-021).

### HU-GERAL-02 — Desempenho nas operações

**História:** Como jogador, eu quero que pesquisas e alterações no meu Deck sejam processadas rapidamente para que eu consiga montar minha lista sem interrupções.

**Requisito não funcional relacionado:** RNF03 — Desempenho.

**Relação com o backlog existente:** pesquisa de cartas (US-009 e US-010), alterações no Main, Extra e Side Deck (US-014 a US-016) e validação (US-021).

### HU-GERAL-03 — Integridade da composição do Deck

**História:** Como jogador, eu quero que o sistema mantenha a composição do meu Deck correta e consistente para que minhas listas não sejam alteradas ou perdidas indevidamente.

**Requisito não funcional relacionado:** RNF04 — Integridade e confiabilidade.

**Relação com o backlog existente:** gerenciamento das cartas e validações do Deck (US-014 a US-016 e US-021), salvamento (US-017) e consulta dos Decks do jogador (US-018).

### HU-GERAL-04 — Disponibilidade do catálogo e dos Decks

**História:** Como jogador, eu quero conseguir acessar meus Decks e o catálogo quando precisar para que eu possa consultar e organizar minhas listas sem interrupções.

**Requisito não funcional relacionado:** RNF05 — Disponibilidade.

**Relação com o backlog existente:** consulta do catálogo e pesquisa de cartas (US-007, US-009 e US-010), salvamento e consulta dos Decks (US-017 e US-018).

## Arquitetura C4 e Modelo Conceitual

Os diagramas C4, o modelo conceitual persistido e os componentes observados no código estão documentados em [Arquitetura C4 — Yu-Gi-Oh! Deck Builder](ARQUITETURA-C4.md).

## Contrato da API

O contrato completo das rotas, parâmetros, DTOs, respostas e erros está em [API WebYugi](API.md).
