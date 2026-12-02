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
- Cartas desejadas.

**Prioridade:** Crítica

---

### US-014 — Gerenciar o Deck

**História de usuário:**

Como jogador, quero alterar o nome e a descrição do Deck, assim como adicionar e remover cartas do Deck, para manter minha organização.

**Descrição das atividades:**

O sistema deverá permitir:
- Adicionar e remover cartas do Deck;
- Alterar nome e descrição do Deck.

O sistema deverá validar:
- Quantidade mínima;
- Quantidade máxima;
- Quantidade máxima de cópias de cada carta;

**Prioridade:** Crítica

---

### US-015 — Salvar Decks

**História de usuário:**

Como jogador, quero salvar meus Decks.

**Descrição das atividades:**

O jogador poderá salvar diferentes Decks.

**Prioridade:** Crítica

---

### US-016 — Visualizar meus Decks

**História de usuário:**

Como jogador, quero visualizar meus Decks, para acessar e administrar minhas listas.

**Descrição das atividades:**

O sistema deverá permitir que o jogador visualize seus Decks cadastrados.

**Prioridade:** Crítica

---

### US-017 — Excluir um Deck

**História de usuário:**

Como jogador, quero excluir um Deck, para remover listas que não utilizo mais.

**Descrição das atividades:**

O sistema deverá solicitar confirmação antes da exclusão.

**Prioridade:** Alta

---

## 5. Validação de Decks

### US-018 — Validar um Deck

**História de usuário:**

Como jogador, quero saber se meu Deck é válido pelas regras de montagem de Deck.

**Descrição das atividades:**

O sistema deverá indicar se um Deck é válido.

A validação deverá apresentar informações sobre:
- Quantidade de cartas no Deck;
- Status geral do Deck.

**Exemplo de apresentação:**

**Deck: Dragão Branco**

| Seção | Quantidade | Status |
|---|---:|---|
| Main Deck | 40/60 cartas | ✓ |

**Status:** DECK VÁLIDO

**Prioridade:** Média

---

## 6. Resumo das prioridades

| Prioridade | Histórias |
|---|---|
| **Crítica** | US-001, US-002, US-005, US-006, US-007, US-008, US-009, US-011, US-012, US-013, US-014, US-015, US-016|
| **Alta** | US-003, US-010 e US-017 |
| **Média** | US-004 e US-018 |

---

## 7. Observações sobre a organização

- As histórias de catálogo foram mantidas separadas para preservar a descrição de visualização do catálogo e a descrição de suas funcionalidades.
- As duas histórias relacionadas à criação de Deck foram mantidas, pois uma descreve os componentes do processo e a outra informa os dados necessários para criar um Deck.
- As prioridades foram preservadas conforme o documento de origem.
