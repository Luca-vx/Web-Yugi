# Desenvolvimento com inteligência artificial

## Escopo deste registro

O responsável pelo WebYugi identifica ChatGPT/Codex como principal ferramenta de IA usada no desenvolvimento. O código-fonte confirma a implementação descrita na [auditoria técnica](TECHNICAL-AUDIT.md), mas não permite atribuir autoria de trechos de código por si só.

Além dos registros locais já consultados, o desenvolvedor forneceu exportações de conversas com prompts de análise arquitetural, segurança do backend, evolução dos filtros do catálogo e correção de uma falha de migration. Esses materiais ampliam as evidências disponíveis. Duas exportações da conversa de arquitetura são idênticas e foram tratadas como uma única conversa. As datas não constam nos textos anexados.

O [registro de prompts](AI-PROMPTS.md) mantém quatro temas representativos, sem duplicar pedidos repetidos. A sequência sobre o erro de migration contém duas mensagens distintas do desenvolvedor. A seleção não pretende representar todas as conversas de desenvolvimento.

## Ferramenta, participação e evidências

| Item | Informação sustentada |
|---|---|
| Ferramenta declarada | ChatGPT/Codex como principal apoio ao desenvolvimento, segundo o responsável pelo projeto |
| Modelo/versão por etapa | Não recuperado nos registros disponíveis |
| Pedidos originais selecionados | Análise de arquitetura; auditoria e implementação de segurança; ajuste dos filtros do catálogo; correção de coluna ausente e revisão subsequente |
| Participação humana observável | O desenvolvedor definiu os objetivos, pediu que a análise precedesse alterações e conduziu revisões/iterações, incluindo a correção de migration e preservação de dados existentes |
| Validações documentadas | Os históricos registram builds, consultas à migration e smoke checks em alguns fluxos; estes são resultados relatados na conversa, não repetidos nesta revisão |

O projeto usa IA como apoio ao processo de engenharia de software. Não há modelo generativo integrado em tempo de execução.

## Como a IA participou

Os registros selecionados mostram um fluxo em que o desenvolvedor forneceu contexto, pediu primeiro a análise e então direcionou implementações específicas. Na parte de segurança, o pedido explicitou preservação da arquitetura e dos dados, compatibilidade com o frontend e validação. Na evolução do catálogo, uma solicitação de UX levou a expor os filtros mais usados e deixar os demais em uma área expansível. Na correção do banco, o erro observado levou à revisão de migration e ao tratamento de dados legados.

Os resultados e arquivos relacionados estão descritos junto a cada prompt em [AI-PROMPTS.md](AI-PROMPTS.md). A análise arquitetural inicial se refere a uma versão anterior do projeto; suas lacunas não devem ser lidas como diagnóstico do estado atual sem comparação com [TECHNICAL-AUDIT.md](TECHNICAL-AUDIT.md).

## Limitações

As exportações fornecidas abrangem conversas específicas, não o histórico completo do projeto. Não há data ou versão do modelo associada a cada prompt nos arquivos recebidos. Os builds e verificações indicados são relatos das conversas anexadas; não foram repetidos na presente atualização documental. O repositório também não contém uma trilha completa de commits que atribua cada linha de código a uma interação de IA.

## Como apresentar o projeto

“Usei o ChatGPT/Codex como apoio no desenvolvimento do WebYugi. Direcionei a ferramenta com pedidos de análise arquitetural, fortalecimento da autenticação, melhorias de experiência no catálogo e correção de um problema real de migration. Também pedi verificações e avaliei resultados registrados, como builds e chamadas locais. Preservei os prompts que consigo recuperar e separo os resultados históricos das verificações feitas agora.”

Adapte essa fala aos exemplos e evidências que o desenvolvedor possa demonstrar em uma conversa de recrutamento.
