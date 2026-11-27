# Prompts selecionados do WebYugi

Este arquivo reúne solicitações originais recuperadas em conversas exportadas fornecidas pelo desenvolvedor. A seleção prioriza prompts que mostram análise arquitetural, segurança, evolução de uma funcionalidade e resolução de um problema real de persistência. Os textos abaixo não foram reescritos. A data não aparece nos anexos. Um dos anexos de arquitetura foi enviado duas vezes com conteúdo idêntico; foi transcrito uma só vez.

Os resultados e verificações são descritos como registros da conversa, não como testes repetidos nesta revisão. Para o estado atual do sistema, consulte a [auditoria técnica](TECHNICAL-AUDIT.md).

## P-001 — Análise arquitetural do backend

**Categoria:** Arquitetura e revisão técnica  
**Data:** Não identificada no arquivo exportado  
**Objetivo:** Pedir uma avaliação do backend em andamento, separando lacunas, arquitetura, contrato HTTP, segurança e próximos passos, sem reescrever a implementação.

**Prompt original:**

````text
Atue como um Arquiteto de Software Sênior e Especialista em Backend. Analise o código do meu projeto backend que se encontra atualmente incompleto.

Por favor, faça a análise focando nos seguintes pontos:
1. **Identificação de Lacunas:** O que falta implementar com base na estrutura atual (regras de negócio, tratamento de exceções, validações, persistência)?
2. **Consistência Arquitetural:** O código mantém uma separação clara de responsabilidades (ex: isolamento de domínio, camadas, DTOs vs Entidades)? Aponte desvios.
3. **Contrato de API / Endpoints:** Os endpoints definidos até agora seguem boas práticas REST (nomes de recursos no plural, verbos HTTP corretos, códigos de status adequados)?
4. **Segurança e Validação:** Há pontos críticos de falha em segurança, ausência de validações de entrada ou tratamento inadequado de erros?
5. **Plano de Ação:** Sugira os próximos 3 passos prioritários para avançar no desenvolvimento deste backend sem refatorar o que já está pronto de forma desnecessária.

Não reescreva todo o código, apenas aponte os pontos de melhoria, os trechos incompletos críticos e forneça exemplos pontuais onde necessário.
````

**Implementação relacionada:** Controllers de usuários, cartas e decks, `AppDbContext`, entidades e DTOs. A conversa registra uma análise do estado daquele momento; não se deve tratar as lacunas descritas nela como descrição do código atual.

**Resultado registrado na conversa:** o diagnóstico destacou separação de responsabilidades, contratos misturados com entidades, autorização, validações, segurança de senhas e operações de deck. O plano priorizou segurança, contratos/validações e conclusão de operações de deck.

**Validação registrada:** análise estática dos arquivos. O prompt pedia diagnóstico, não implementação; não há teste de sistema atribuído a esta solicitação.

## P-002 — Auditoria e fortalecimento da segurança

**Categoria:** Segurança e autenticação  
**Data:** Não identificada no arquivo exportado  
**Objetivo:** Solicitar uma auditoria antes das alterações e implementar proteções para senhas, cadastro, login, sessões, recuperação, banco de dados e compatibilidade com o frontend.

**Prompt original:**

````text
# Auditoria, Fortalecimento e Implementação de Segurança no Backend

Atue como um **Engenheiro de Software Sênior especializado em Cybersecurity, Application Security, Backend Development e Arquitetura de Sistemas**.

Estou desenvolvendo uma aplicação e desejo aumentar significativamente a segurança do meu backend, principalmente nos mecanismos de cadastro, autenticação, login, gerenciamento de senhas e proteção de dados dos usuários.

Sua tarefa é analisar integralmente o código-fonte do backend, identificar vulnerabilidades e implementar melhorias de segurança diretamente no projeto.

**IMPORTANTE: Não comece modificando o código imediatamente. Primeiro, realize uma análise estrutural completa para compreender a arquitetura, as tecnologias, os mecanismos de autenticação e as possíveis vulnerabilidades existentes.**

## 1. Análise inicial do projeto

Examine toda a estrutura do backend, incluindo:

- Organização de diretórios e pacotes.
- Entidades e modelos de usuários.
- Controllers e endpoints de autenticação.
- Serviços responsáveis pelo cadastro e login.
- Repositórios e acesso ao banco de dados.
- Configurações de segurança.
- Middlewares, filtros e interceptadores.
- Gerenciamento de sessões e tokens.
- Arquivos de configuração e variáveis de ambiente.
- Dependências e bibliotecas utilizadas.
- Testes automatizados existentes.

Identifique como o sistema atualmente realiza:

1. Cadastro de usuários.
2. Armazenamento de senhas.
3. Autenticação de usuários.
4. Validação de credenciais.
5. Geração e validação de tokens.
6. Controle de acesso a endpoints protegidos.
7. Recuperação e alteração de senhas.

Não presuma que tecnologias específicas já estão implementadas. Identifique primeiro a stack tecnológica e trabalhe com as soluções mais adequadas a ela.

## 2. Implementação de armazenamento seguro de senhas

Implemente um mecanismo seguro de armazenamento de senhas.

Requisitos:

- Nunca armazenar senhas em texto puro.
- Utilizar algoritmos modernos de hash específicos para senhas.
- Priorizar Argon2id.
- Caso não seja adequado à stack existente, considerar BCrypt ou PBKDF2 com parâmetros seguros.
- Utilizar salt único e aleatório para cada senha.
- Configurar parâmetros de custo adequados à tecnologia escolhida.
- Garantir que o processo de autenticação compare hashes de maneira segura.
- Nunca retornar hashes de senhas nas respostas da API.
- Impedir que logs, mensagens de erro ou exceções exponham senhas.

Não implemente hash manual utilizando SHA-256, MD5 ou algoritmos genéricos sem mecanismos próprios de proteção contra ataques de força bruta.

Caso existam usuários cadastrados anteriormente com senhas em texto puro ou em outro formato, apresente uma estratégia segura de migração, sem comprometer a integridade das contas.

## 3. Fortalecimento do sistema de cadastro

Revise e melhore o processo de registro de usuários.

Implemente:

- Validação rigorosa dos dados recebidos.
- Validação de formato de e-mail.
- Verificação de e-mails duplicados.
- Política de senhas fortes.
- Comprimento mínimo adequado para senhas.
- Bloqueio de senhas extremamente comuns ou comprometidas, quando viável.
- Normalização de e-mails e identificadores.
- Proteção contra mass assignment.
- Proteção contra injeção SQL.
- Respostas padronizadas para erros de cadastro.
- Proteção para impedir a criação indevida de usuários com privilégios administrativos.

Garanta que campos sensíveis, como permissões, cargos, roles e níveis de acesso, não possam ser definidos livremente pelo usuário durante o cadastro público.

## 4. Fortalecimento do sistema de login

Revise o processo de autenticação e implemente mecanismos para reduzir tentativas de acesso indevidas.

Considere:

- Rate limiting para tentativas de login.
- Proteção contra ataques de força bruta.
- Atrasos progressivos ou bloqueios temporários.
- Mensagens de erro que não revelem se determinado e-mail está cadastrado.
- Validação segura das credenciais.
- Proteção contra ataques de enumeração de usuários.
- Registro de tentativas suspeitas.
- Proteção contra ataques de credential stuffing.

Evite bloqueios permanentes de contas que possam ser utilizados maliciosamente para impedir o acesso de usuários legítimos.

## 5. Segurança de tokens e autenticação

Analise o mecanismo atual de autenticação e fortaleça-o.

Caso o projeto utilize JWT, examine:

- Algoritmo de assinatura.
- Tamanho e segurança da chave secreta.
- Tempo de expiração dos tokens.
- Validação de assinatura.
- Validação de issuer e audience, quando aplicável.
- Validação de expiração e demais claims.
- Proteção contra aceitação de algoritmos indevidos.
- Estratégia de renovação de tokens.
- Estratégia de revogação e logout.

Considere implementar:

- Access Tokens com duração curta.
- Refresh Tokens com rotação.
- Armazenamento seguro de Refresh Tokens, preferencialmente em formato hash no banco.
- Detecção de reutilização de Refresh Tokens.
- Revogação de sessões.
- Invalidação de tokens comprometidos.

Não implemente mecanismos desnecessários. Escolha uma arquitetura compatível com o funcionamento atual do projeto.

Caso o sistema utilize cookies para autenticação, avalie as propriedades HttpOnly, Secure e SameSite, além da necessidade de proteção CSRF.

## 6. Recuperação e alteração de senhas

Caso ainda não exista, implemente uma arquitetura segura para recuperação de senhas.

Requisitos:

- Geração de tokens aleatórios e criptograficamente seguros.
- Tokens de recuperação de uso único.
- Expiração curta dos tokens.
- Armazenamento de hashes dos tokens no banco.
- Invalidação após utilização.
- Respostas que não permitam identificar se uma conta existe.
- Revogação de sessões antigas após a redefinição da senha, quando apropriado.

A alteração de senha deve exigir validações adequadas e nunca expor informações sensíveis.

## 7. Segurança geral do backend

Realize uma auditoria adicional para identificar vulnerabilidades que possam comprometer a aplicação.

Avalie e implemente, quando aplicável:

- Proteção contra SQL Injection.
- Proteção contra XSS, considerando os dados retornados pela API.
- Proteção contra CSRF, conforme o mecanismo de autenticação.
- Configuração adequada de CORS.
- Validação e sanitização de entradas.
- Proteção contra exposição de informações sensíveis.
- Tratamento seguro de exceções.
- Configuração adequada de headers HTTP de segurança.
- Proteção contra mass assignment.
- Controle de acesso baseado em permissões.
- Princípio do menor privilégio.
- Segurança das variáveis de ambiente.
- Proteção de dados sensíveis nos logs.
- Análise de dependências vulneráveis.

Caso existam diferentes níveis de acesso, preserve as regras de autorização existentes e verifique se um usuário não consegue acessar ou modificar recursos pertencentes a outro usuário.

## 8. Banco de dados e persistência

Analise se a estrutura atual do banco de dados atende aos requisitos de segurança.

Verifique:

- Campos de armazenamento de senhas.
- Tipos e tamanhos das colunas.
- Restrições de unicidade.
- Integridade referencial.
- Armazenamento de Refresh Tokens.
- Armazenamento de sessões e tentativas de autenticação.
- Índices necessários.
- Exposição indevida de informações pessoais.

Se forem necessárias alterações estruturais, crie migrations compatíveis com o mecanismo de versionamento já utilizado pelo projeto.

Não apague dados existentes nem recrie tabelas sem necessidade.

## 9. Testes e validação

Após implementar as melhorias, crie ou atualize testes automatizados.

Os testes devem contemplar:

**Cadastro:**
- Cadastro válido.
- E-mail duplicado.
- Senha inválida.
- Tentativa de atribuir privilégios administrativos.
- Dados obrigatórios ausentes.

**Login:**
- Credenciais válidas.
- Senha incorreta.
- Usuário inexistente.
- Tentativas excessivas de autenticação.
- Tokens inválidos ou expirados.

**Tokens:**
- Token válido.
- Token adulterado.
- Token expirado.
- Refresh Token reutilizado.
- Token revogado.

**Autorização:**
- Usuário sem permissão tentando acessar recurso protegido.
- Usuário tentando acessar informações de outra conta.
- Tentativa de executar operações administrativas sem autorização.

Utilize as ferramentas de testes já adotadas pelo projeto e mantenha os testes isolados sempre que possível.

## 10. Documentação das alterações

Ao concluir, apresente um relatório contendo:

1. Vulnerabilidades identificadas.
2. Problemas encontrados na implementação original.
3. Tecnologias e mecanismos de segurança adotados.
4. Arquivos criados.
5. Arquivos modificados.
6. Alterações realizadas no banco de dados.
7. Novos endpoints, caso existam.
8. Dependências adicionadas ou atualizadas.
9. Testes executados e respectivos resultados.
10. Recomendações adicionais para produção.

Explique também como configurar corretamente as novas variáveis de ambiente e como executar migrations e testes.

## 11. Regras obrigatórias de implementação

- Preserve a arquitetura atual do projeto.
- Não reescreva o backend inteiro.
- Não substitua tecnologias sem justificativa técnica.
- Não remova funcionalidades existentes.
- Não modifique regras de negócio sem necessidade.
- Não exponha segredos ou credenciais.
- Não coloque chaves secretas diretamente no código.
- Não utilize configurações inseguras apenas para facilitar os testes.
- Não considere uma funcionalidade segura apenas porque os testes básicos passaram.
- Evite adicionar dependências desnecessárias.
- Mantenha compatibilidade com o frontend existente.
- Crie migrations reversíveis quando possível.
- Não faça alterações destrutivas no banco de dados.

**Priorize segurança, manutenibilidade, compatibilidade e qualidade arquitetural.**

## 12. Fluxo de execução

Siga obrigatoriamente esta ordem:

**ETAPA 1 — Auditoria:** Analise o backend completo e identifique vulnerabilidades.

**ETAPA 2 — Diagnóstico:** Apresente os problemas encontrados, classificando-os por criticidade (Crítica, Alta, Média e Baixa).

**ETAPA 3 — Planejamento:** Apresente as tecnologias e alterações que pretende implementar, justificando suas escolhas.

**ETAPA 4 — Implementação:** Atualize os arquivos necessários, implementando as melhorias diretamente no código.

**ETAPA 5 — Testes:** Execute os testes automatizados e corrija os problemas encontrados.

**ETAPA 6 — Relatório:** Documente todas as alterações e apresente o estado final da segurança do backend.

Não encerre o trabalho apenas com recomendações teóricas. O objetivo é realizar uma atualização efetiva do código-fonte.

Se encontrar uma decisão que possa comprometer dados existentes, exigir alteração incompatível no frontend ou apresentar risco de indisponibilidade, interrompa aquela alteração específica, explique o risco e proponha uma estratégia segura antes de prosseguir.
````

**Implementação relacionada:** `UsersController`, `Program.cs`, `AppDbContext`, `PasswordResetToken`, `PasswordResetEmailSender`, `LegacyPasswordMigrationService` e migrations de autenticação. No código atual, o login usa cookie, `PasswordHasher`, limite de tentativas e resposta genérica; há tokens de redefinição armazenados como hash e migração de senhas legadas.

**Resultado registrado na conversa:** a resposta final relata uso de `PasswordHasher` do ASP.NET Core, rate limiting, normalização de identificadores, tokens de redefinição de uso único e migração compatível com contas existentes. A conversa também explicita que a interface ainda não oferece tela de redefinição.

**Validação registrada na conversa:** builds do backend e frontend relatados como aprovados; a conversa relata ainda verificação de migration e chamadas HTTP locais. A solução não tinha testes automatizados. Esses resultados são históricos e não foram repetidos nesta atualização documental.

## P-003 — Melhorar a experiência dos filtros do catálogo

**Categoria:** Frontend e experiência do usuário  
**Data:** Não identificada no arquivo exportado  
**Objetivo:** Simplificar os filtros visíveis e permitir abrir os filtros avançados quando necessário.

**Prompt original:**

````text
remodele o filtro de tag das cartas para mostrar apenas pesquisar por nome e mostrar somente cartas favoritas; alem disso o usuario poder expandir para apresentar as outras tags
````

**Implementação relacionada:** `src/features/dashboard/pages/CatalogPage.tsx` e `src/styles/design-system.css`.

**Resultado registrado na conversa:** pesquisa por nome e filtro de favoritos permanecem à vista; os demais filtros ficam em uma seção expansível, com indicação de filtros ativos.

**Validação registrada na conversa:** `npm run build` relatado como concluído sem erros. A conversa não registra teste de usabilidade com recrutadores ou usuários externos.

## P-004 — Corrigir falha de schema e preservar dados legados

**Categoria:** Correção de bug, persistência e migrações  
**Data:** Não identificada no arquivo exportado  
**Objetivo:** Resolver erro PostgreSQL por coluna de e-mail normalizado ausente e, na continuação, fazer uma revisão mais ampla dos problemas encontrados.

**Prompts originais da sequência:**

````text
o sistema esta gerando o seguinte erro, corrija:
42703: coluna u.NormalizedEmail não existe

analise o codigo e corrija todos os erros do sistema e problemas que podem existir
````

**Implementação relacionada:** migration `20261108210325_HardenAuthentication`, `AppDbContext`, `UsersController`, `LegacyPasswordMigrationService` e documentação de execução.

**Resultado registrado na conversa:** a tentativa da migration encontrou identificadores legados fora dos limites novos. O histórico relata ajuste para preservar nomes/e-mails sem truncamento, aplicação da migration e migração de 9 senhas antigas para hash. O texto final da conversa relata que login e catálogo responderam aos smoke checks e que os builds passaram.

**Validação registrada na conversa:** build backend, build frontend, consulta ao histórico de migrations e chamadas HTTP locais relatados no próprio histórico. A execução de `dotnet test` não encontrou testes automatizados. Estes resultados descrevem aquela sessão; não foram reexecutados nesta revisão.

## Critério de seleção e itens omitidos

Foram mantidos quatro temas distintos e úteis para demonstrar como o desenvolvedor direcionou a IA: análise arquitetural, segurança aplicada, decisão de interface para o catálogo e resolução de uma falha de migration com preservação de dados. Os dois anexos de arquitetura eram idênticos e contam como uma única transcrição. Foram omitidas solicitações menores ou repetidas de ajustes de sidebar/ícones, pedidos de design que não acrescentavam evidência técnica relevante e mudanças pontuais de cópia ou espaçamento.
