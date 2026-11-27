# WebYugi — Histórias de Usuário

## 1. Autenticação e gerenciamento de conta

### US-001 — Cadastro de usuário

**História de usuário:**

Como visitante, quero criar uma conta na plataforma, para poder utilizar as funcionalidades de gerenciamento de Decks.

**Descrição das atividades:**

O sistema deverá permitir que um visitante crie uma conta.

**Dados mínimos:**
- Nome de usuário;
- E-mail;
- Senha;
- Confirmação de senha.

**O sistema deverá verificar se:**
- O e-mail já está cadastrado;
- O nome de usuário já existe;
- A senha atende aos requisitos mínimos.

**Prioridade:** Crítica

---

### US-002 — Login

**História de usuário:**

Como usuário cadastrado, quero realizar login, para acessar meus Decks e recursos pessoais.

**Descrição das atividades:**

O sistema deverá permitir autenticação utilizando:
- E-mail ou nome de usuário;
- Senha.

Após a autenticação, o usuário deverá receber uma sessão/token válido.

**Prioridade:** Crítica

---

### US-003 — Recuperação de senha

**História de usuário:**

Como usuário, quero recuperar minha senha, para voltar a acessar minha conta caso eu a esqueça.

**Descrição das atividades:**

O sistema deverá permitir que o usuário solicite a recuperação de senha.

**Prioridade:** Alta

---

### US-004 — Edição de perfil

**História de usuário:**

Como usuário, quero editar meu perfil, para manter minhas informações pessoais atualizadas.

**Descrição das atividades:**

O jogador poderá:
- Alterar nome de usuário;
- Alterar senha;
- Configurar preferências;
- Visualizar estatísticas.

**Prioridade:** Média

---

## 2. Apresentação da plataforma

### US-005 — Acessar a página inicial

**História de usuário:**

Como visitante, quero acessar a página inicial da plataforma, para conhecer o sistema e suas principais funcionalidades.

**Descrição das atividades:**

A página inicial deverá apresentar:
- Apresentação;
- Login;
- Cadastro;
- Informações sobre o jogo.

**Prioridade:** Crítica

---

### US-006 — Visualizar apresentação da plataforma

**História de usuário:**

Como visitante, quero visualizar uma apresentação da plataforma, para entender sua finalidade e como ela pode me ajudar a montar meus Decks.

**Descrição das atividades:**

A apresentação deverá abordar:
- Decks;
- Perfil.

**Prioridade:** Crítica

---

## 3. Catálogo e pesquisa de cartas

### US-007 — Visualizar catálogo de cartas

**História de usuário:**

Como jogador, quero visualizar o catálogo de cartas disponíveis, para conhecer as cartas que posso utilizar na plataforma.

**Descrição das atividades:**

O sistema deverá possuir um catálogo contendo as cartas disponíveis para utilização.

Cada carta deverá possuir informações como:
- ID;
- Nome;
- Tipo;
- Subtipo;
- Atributo;
- Nível/Rank;
- ATK;
- DEF;
- Descrição;
- Efeito;
- Tipo de monstro;
- Materiais necessários;
- Imagem;
- Raridade, caso aplicável.

**Prioridade:** Crítica

---

### US-008 — Visualizar funcionalidades do catálogo

**História de usuário:**

Como jogador, quero visualizar o catálogo de cartas disponíveis, para conhecer as cartas existentes na plataforma.

**Descrição das atividades:**

O catálogo deverá disponibilizar:
- Pesquisa;
- Filtros;
- Detalhes das cartas.

**Prioridade:** Crítica

---

### US-009 — Pesquisar cartas

**História de usuário:**

Como jogador, quero pesquisar uma carta pelo nome, para encontrá-la rapidamente.

**Descrição das atividades:**

O jogador poderá pesquisar cartas por:
- Nome;
- Tipo;
- Atributo;
- Nível;
- ATK;
- DEF;
- Categoria;
- Tipo de monstro;
- Texto do efeito.

**Prioridade:** Crítica

---

### US-010 — Filtrar cartas por características

**História de usuário:**

Como jogador, quero filtrar cartas por características, para encontrar cartas que atendam aos critérios que procuro.

**Descrição das atividades:**

O sistema deverá permitir combinar múltiplos filtros.

**Exemplo:**

Monstro + LIGHT + Nível 4 + Guerreiro.

**Prioridade:** Alta

---

### US-011 — Visualizar detalhes de uma carta

**História de usuário:**

Como jogador, quero visualizar os detalhes de uma carta, para conhecer suas características e seu efeito.

**Descrição das atividades:**

O usuário poderá abrir uma carta e visualizar todas as informações disponíveis.

**Prioridade:** Crítica

---

## 4. Criação e gerenciamento de Decks

### US-012 — Criar um novo Deck

**História de usuário:**

Como jogador, quero criar um novo Deck, para montar uma lista de cartas.

**Descrição das atividades:**

O processo de criação deverá contemplar:
- Main Deck;
- Extra Deck;
- Side Deck;
- Pesquisa de cartas;
- Validação.

**Prioridade:** Crítica

---

### US-013 — Criar e organizar um Deck

**História de usuário:**

Como jogador, quero criar um Deck, para organizar as cartas que pretendo utilizar.

**Descrição das atividades:**

O jogador poderá criar um novo Deck.

Deverá informar:
- Nome;
- Formato/regras aplicáveis;
- Cartas desejadas.

**Prioridade:** Crítica

---

### US-014 — Gerenciar o Main Deck

**História de usuário:**

Como jogador, quero alterar o nome e a descrição do Deck, assim como adicionar e remover cartas do Main Deck, para manter minha organização.

**Descrição das atividades:**

O sistema deverá permitir:
- Adicionar e remover cartas do Main Deck;
- Alterar nome e descrição do Deck.

O sistema deverá validar:
- Quantidade mínima;
- Quantidade máxima;
- Quantidade máxima de cópias de cada carta;
- Restrições da banlist.

**Prioridade:** Crítica

---

### US-015 — Gerenciar o Extra Deck

**História de usuário:**

Como jogador, quero alterar o nome e a descrição do Deck, assim como adicionar e remover cartas do Extra Deck, para manter minha organização.

**Descrição das atividades:**

O sistema deverá permitir administrar o Extra Deck.

No escopo definido, deverão ser consideradas:
- Fusões;
- Sincros;
- Xyz.

Pêndulo e Link não deverão ser suportados.

**Prioridade:** Crítica

---

### US-016 — Gerenciar o Side Deck

**História de usuário:**

Como jogador, quero administrar o Side Deck, para manter minha organização.

**Descrição das atividades:**

O sistema deverá permitir criar e administrar um Side Deck.

**Prioridade:** Crítica

---

### US-017 — Salvar Decks

**História de usuário:**

Como jogador, quero salvar meus Decks.

**Descrição das atividades:**

O jogador poderá salvar diferentes Decks.

**Prioridade:** Crítica

---

### US-018 — Visualizar meus Decks

**História de usuário:**

Como jogador, quero visualizar meus Decks, para acessar e administrar minhas listas.

**Descrição das atividades:**

O sistema deverá permitir que o jogador visualize seus Decks cadastrados.

**Prioridade:** Crítica

---

### US-019 — Duplicar um Deck

**História de usuário:**

Como jogador, quero duplicar um Deck existente, para criar uma nova versão sem alterar o original.

**Descrição das atividades:**

O sistema poderá permitir duplicar um Deck existente para criar uma nova versão.

**Prioridade:** Média

---

### US-020 — Excluir um Deck

**História de usuário:**

Como jogador, quero excluir um Deck, para remover listas que não utilizo mais.

**Descrição das atividades:**

O sistema deverá solicitar confirmação antes da exclusão.

**Prioridade:** Alta

---

## 5. Validação de Decks

### US-021 — Validar um Deck

**História de usuário:**

Como jogador, quero saber se meu Deck é válido pelas regras de montagem de Deck.

**Descrição das atividades:**

O sistema deverá indicar se um Deck é válido.

A validação deverá apresentar informações sobre:
- Quantidade de cartas no Main Deck;
- Quantidade de cartas no Extra Deck;
- Quantidade de cartas no Side Deck;
- Restrições da banlist;
- Status geral do Deck.

**Exemplo de apresentação:**

**Deck: Dragão Branco**

| Seção | Quantidade | Status |
|---|---:|---|
| Main Deck | 40/60 cartas | ✓ |
| Extra Deck | 8/15 cartas | ✓ |
| Side Deck | 10/15 cartas | ✓ |
| Banlist | Nenhuma carta proibida | ✓ |

**Status:** DECK VÁLIDO

**Prioridade:** Média

---

## 6. Resumo das prioridades

| Prioridade | Histórias |
|---|---|
| **Crítica** | US-001, US-002, US-005, US-006, US-007, US-008, US-009, US-011, US-012, US-013, US-014, US-015, US-016, US-017 e US-018 |
| **Alta** | US-003, US-010 e US-020 |
| **Média** | US-004, US-019 e US-021 |

---

## 7. Observações sobre a organização

- As histórias de catálogo foram mantidas separadas para preservar a descrição de visualização do catálogo e a descrição de suas funcionalidades.
- As duas histórias relacionadas à criação de Deck foram mantidas, pois uma descreve os componentes do processo e a outra informa os dados necessários para criar um Deck.
- As atividades de gerenciamento do Main Deck, Extra Deck e Side Deck foram separadas para facilitar a implementação e os testes.
- A história de Side Deck foi organizada com foco na administração do próprio Side Deck, mantendo a atividade descrita originalmente.
- As prioridades foram preservadas conforme o documento de origem.

**Observação:** as regras específicas de formatos, limites de cartas e banlists deverão ser detalhadas posteriormente, conforme as regras de montagem de Deck que serão adotadas pelo WebYugi.