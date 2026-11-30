# AGENTS.md — Yu-Gi-Oh! Deck Builder

## 1. Objetivo

Este documento estabelece as regras obrigatórias de desenvolvimento do Yu-Gi-Oh! Deck Builder. Todas as implementações realizadas manualmente ou com auxílio de inteligência artificial devem respeitar estas diretrizes.

O objetivo é garantir legibilidade, manutenibilidade, segurança, consistência arquitetural e facilidade de testes.

## 2. Arquitetura do projeto

O projeto utiliza uma arquitetura monolítica MVC organizada em camadas.

### 2.1 Controllers

Responsabilidades:

- Receber e interpretar requisições HTTP.
- Validar os dados básicos de entrada.
- Acionar os Services correspondentes.
- Retornar respostas HTTP apropriadas.

Restrições:

- Não implementar regras de negócio.
- Não realizar consultas SQL diretamente.
- Não acessar o banco de dados diretamente.
- Não concentrar múltiplas responsabilidades em um único Controller.

### 2.2 Services

Responsabilidades:

- Implementar as regras de negócio.
- Coordenar operações entre entidades e Repositories.
- Validar operações de criação, edição e exclusão.
- Centralizar as regras de montagem e validação de Decks.

Restrições:

- Não depender diretamente de Controllers.
- Não retornar objetos específicos de resposta HTTP.
- Não duplicar regras de negócio já existentes.

### 2.3 Models

Responsabilidades:

- Representar as entidades e estruturas do domínio.
- Definir propriedades e relacionamentos.
- Preservar a integridade dos dados.

Restrições:

- Evitar concentrar regras de aplicação nas entidades.
- Não incluir lógica de apresentação.
- Não armazenar informações derivadas sem necessidade.

### 2.4 Repositories

Responsabilidades:

- Realizar operações de persistência.
- Consultar, inserir, atualizar e remover registros.
- Encapsular o acesso ao PostgreSQL e ao ORM utilizado.

Restrições:

- Não implementar regras de negócio.
- Não realizar validações específicas do Deck Builder.
- Não retornar respostas HTTP.

### 2.5 DTOs

Responsabilidades:

- Definir os dados recebidos e enviados pela API.
- Separar os contratos HTTP das entidades internas.
- Evitar exposição desnecessária de informações.

### 2.6 Exceptions

Responsabilidades:

- Centralizar exceções específicas da aplicação.
- Padronizar a comunicação de erros.
- Permitir tratamento consistente de falhas.

## 3. Convenções de nomenclatura

- Classes e métodos devem utilizar PascalCase.
- Variáveis e parâmetros devem utilizar camelCase.
- Interfaces devem começar com a letra I.
- Constantes devem utilizar PascalCase.
- DTOs devem possuir nomes descritivos, indicando sua finalidade.
- Métodos devem representar claramente a ação executada.

Exemplos:

- `DeckService`
- `IDeckRepository`
- `CreateDeckRequest`
- `DeckValidationResult`
- `ValidateDeck()`
- `cardRepository`

Evitar nomes genéricos como `Manager`, `Helper`, `Data` e `Process` quando não expressarem claramente a responsabilidade.

## 4. Limites de complexidade e tamanho

As seguintes regras devem ser observadas:

| Critério                     | Limite recomendado |
| ---------------------------- | -----------------: |
| Linhas por método            |                 30 |
| Parâmetros por método        |                  4 |
| Linhas por classe            |                300 |
| Níveis de aninhamento        |                  3 |
| Complexidade ciclomática     |                 10 |
| Responsabilidades por classe |        1 principal |

Quando um método ultrapassar esses limites, avaliar a possibilidade de dividir sua implementação em métodos menores e especializados.

Não criar abstrações desnecessárias apenas para atingir limites numéricos.

## 5. Tratamento de erros

- Não utilizar blocos catch vazios.
- Não ignorar exceções silenciosamente.
- Não retornar mensagens técnicas ou stack traces diretamente ao usuário.
- Utilizar respostas HTTP adequadas ao tipo de erro.
- Validar dados recebidos antes de executar operações críticas.
- Registrar erros relevantes por meio de logging.
- Evitar capturar exceções genéricas quando for possível tratar exceções específicas.

Os erros devem possuir mensagens claras e consistentes.

## 6. Regras de comentários

- Escrever código preferencialmente autoexplicativo.
- Utilizar comentários para justificar decisões não óbvias.
- Documentar métodos públicos quando sua utilização exigir esclarecimentos adicionais.
- Não utilizar comentários para descrever operações triviais.
- Atualizar ou remover comentários quando o código correspondente mudar.
- Evitar código comentado e instruções obsoletas.

## 7. Regras de negócio específicas

- Cada Deck deve pertencer a um único usuário.
- Um usuário não pode visualizar ou modificar Decks de outros usuários.
- A validação de Deck deve acontecer no backend.
- As regras de composição devem respeitar o formato.
- As operações de montagem devem preservar a integridade das quantidades de cartas.
- A validação não deve depender exclusivamente da interface frontend.

## 8. Testes obrigatórios

Toda funcionalidade nova ou alteração de regra de negócio deve possuir testes correspondentes.

Prioridades:

1. Testes unitários para Services e regras de negócio.
2. Testes para validação de Decks.
3. Testes de integração para operações de persistência.
4. Testes de API para endpoints importantes.

Os testes devem contemplar:

- Cenários de sucesso.
- Dados inválidos.
- Valores nulos ou ausentes quando aplicável.
- Falhas de persistência.
- Tentativas de acesso não autorizado.
- Limites das regras de negócio.

Não considerar uma funcionalidade concluída enquanto seus testes correspondentes não forem executados com sucesso.

## 9. Segurança

- Nunca armazenar senhas em texto puro.
- Utilizar mecanismos seguros de hash de senhas.
- Não expor segredos, tokens ou credenciais no código.
- Validar a identidade do usuário no backend.
- Verificar a propriedade dos Decks antes de permitir alterações.
- Não confiar em identificadores de usuário enviados livremente pelo frontend.
- Utilizar consultas parametrizadas ou mecanismos seguros do ORM.

## 10. Orientações para utilização de IA

Ao gerar ou modificar código, a IA deve:

1. Ler este documento antes de propor alterações.
2. Respeitar a arquitetura existente.
3. Reutilizar componentes e serviços existentes quando apropriado.
4. Evitar duplicação de código.
5. Não introduzir dependências sem justificativa.
6. Não modificar funcionalidades fora do escopo solicitado.
7. Implementar testes para as alterações realizadas.
8. Informar arquivos modificados e decisões importantes.
9. Identificar possíveis conflitos com regras existentes.
10. Não afirmar que testes passaram sem executá-los.

## 11. Critérios de qualidade

Toda implementação deve priorizar:

- Legibilidade.
- Simplicidade.
- Baixo acoplamento.
- Alta coesão.
- Reutilização responsável.
- Segurança.
- Testabilidade.
- Consistência com a arquitetura MVC.

Em caso de conflito entre uma implementação solicitada e estas regras, a IA deve apontar o conflito antes de realizar alterações estruturais.
