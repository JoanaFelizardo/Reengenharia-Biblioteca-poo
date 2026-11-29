# Registro e rastreabilidade do uso de inteligência artificial

**Avaliação prática integradora — Biblioteca Comunitária**

Este arquivo (`docs/uso-ia.md`) integra a entrega obrigatória. Consulte a seção 9.1 e o Apêndice A do enunciado para conhecer os usos permitidos e as regras de preenchimento.

**Marque a declaração correspondente:**

- [ ] Não utilizei IA generativa durante o desenvolvimento deste trabalho.
- [X] Utilizei IA generativa apenas nos usos permitidos pelo enunciado e registrei abaixo as interações relevantes.

Se não utilizou IA, marque a primeira declaração e apague as fichas vazias. Se utilizou, marque a segunda e duplique a ficha. Não há número mínimo de prompts; sua quantidade não gera nota.

## Interação 01 — Organização do roteiro de entregas e etapas do projeto

| Campo | Registro do estudante |
|---|---|
| **Data** | 26/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Organizar as entregas obrigatórias do enunciado em uma lista sequencial para planejar a ordem de execução (modelagem UML, documentação, refatoração de código e testes). |
| **Prompt enviado (texto literal)** | "Com base nas regras da avaliação da Reengenharia da Biblioteca Comunitária, organize em uma lista passo a passo todas as entregas que preciso fazer e qual deve ser a primeira etapa" |
| **Contribuição recebida** | Lista ordenada das etapas do trabalho, priorizando o diagnóstico do legado e a modelagem UML antes da refatoração do código e da escrita dos testes. |
| **Utilização no trabalho** | Aproveitada como guia de organização pessoal para dividir o desenvolvimento em marcos claros e evitar retrabalho entre diagrama e implementação. |
| **Verificação realizada** | Conferência item a item com o checklist de entrega do enunciado (`AVALIACAO_BIBLIOTECA.pdf` e `LEIA_ANTES.md`). |
| **Elementos afetados** | Planejamento geral do repositório (`docs/` e `src/`). |


## Interação 02 — Estruturação inicial de `docs/decisoes.md` a partir das decisões prévias

| Campo | Registro do estudante |
|---|---|
| **Data** | 26/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Estruturar em seções claras o rascunho de decisões arquiteturais que eu já havia elaborado previamente em arquivo anexo. |
| **Prompt enviado (texto literal)** | "Enviei um arquivo com as minhas decisões prévias de modelagem me ajude a organizar esse conteúdo na estrutura do docs/decisoes.md, mantendo as minhas escolhas e melhorando a clareza do texto" |
| **Contribuição recebida** | Organização do rascunho em tópicos técnicos (diagnóstico do legado, encapsulamento, princípios SOLID aplicados e contratos assíncronos), preservando as justificativas originais. |
| **Utilização no trabalho** | Aproveitada como base estrutural do documento `docs/decisoes.md`, que depois foi refinado conforme a evolução do diagrama e do código. |
| **Verificação realizada** | Revisão de cada tópico com as minhas anotações originais e os requisitos R01–R20. |
| **Elementos afetados** | `docs/decisoes.md`. |

## Interação 03 — Refinamento do diagrama UML 2.5.1 e revisão das escolhas de modelagem

| Campo | Registro do estudante |
|---|---|
| **Data** | 27/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Validar as escolhas de modelagem no diagrama de classes (manter `Renovacao` pública, visibilidade de atributos/métodos, associações e multiplicidades) e identificar detalhes omitidos. |
| **Prompt enviado (texto literal)** | "revise o meu diagrama e verifique se as minhas escolhas estão corretas aos requisitos" |
| **Contribuição recebida** | Apontamento de ajustes pontuais no diagrama (como a assinatura de `contem(exemplar: Exemplar): boolean`, modificadores `{readOnly}` em `Filial` e alinhamento das setas entre `CentralCirculacao`, `Emprestimo` e `PoliticaPrazo`). |
| **Utilização no trabalho** | Aproveitada para corrigir os detalhes visuais no Draw.io e manter minha decisão de manter `Renovacao` como classe pública no modelo. |
| **Verificação realizada** | Conferência manual de todas as classes e relacionamentos em `docs/diagrama-final.drawio`  |
| **Elementos afetados** | `docs/diagrama-final.drawio` e `docs/diagrama-final.png`. |

## Interação 04 — Revisão de encapsulamento e invariantes em `src/legado.ts`

| Campo | Registro do estudante |
|---|---|
| **Data** | 28/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Revisar a refatoração de `src/legado.ts` para fechar brechas de mutabilidade externa em tempo de execução e garantir conformidade com o diagrama UML. |
| **Prompt enviado (texto literal)** | "revise o meu código legado.ts considerando o diagrama final e me aponte apenas os trechos que precisam de ajuste para proteger o encapsulamento sem usar recursos avançados que não vimos em aula" |
| **Contribuição recebida** | Sugestão de uso de campos privados reais (`#`) do ECMAScript para proteção em runtime, validação por referência (`filial.contem(this)`), congelamento do histórico em `listarRenovacoes()` e correção de um erro de digitação em mensagem de exceção. |
| **Utilização no trabalho** | Aproveitada para blindar os atributos internos de `Exemplar`, `Filial`, `Emprestimo`, `PublicadorEmprestimo` e `CentralCirculacao` com `#`, mantendo a sintaxe clara e alinhada ao que foi estudado. |
| **Verificação realizada** | Leitura linha a linha de `src/legado.ts`, verificação de tipos com TypeScript e comparação com os contratos R01–R20. |
| **Elementos afetados** | `src/legado.ts`. |

## Interação 05 — Cobertura de casos de borda e fluxos assíncronos em `tests/legado.test.ts`

| Campo | Registro do estudante |
|---|---|
| **Data** | 28/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Estruturar a suíte de testes cobrindo explicitamente os 20 requisitos (T01–T20), incluindo proteção em runtime (`#`) e a ordem estrita de execução assíncrona no R19. |
| **Prompt enviado (texto literal)** | "atualize legado.test.ts cobrindo todos os casos T01 a T20, incluindo teste pendentes no R19, propagação de erros e de encapsulamento" |
| **Contribuição recebida** | Estruturação dos 21 testes unitários organizados por grupo de requisitos, utilizando `Promise` pendente e microtasks (`Promise.resolve()`) para validar que o aviso ao leitor não dispara antes do salvamento concluir. |
| **Utilização no trabalho** | Aproveitada para terminar de consolidar a suíte de testes e garantir que nenhuma regressão ou quebra de contrato passe despercebida. |
| **Verificação realizada** | Execução local via terminal (`npm test`), confirmando a aprovação dos 21 testes sem erros de compilação ou runtime. |
| **Elementos afetados** | `tests/legado.test.ts`. |

## Interação 06 — Revisão final de `docs/decisoes.md` após consolidação do código

| Campo | Registro do estudante |
|---|---|
| **Data** | 29/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Atualizar e revisar o português de `docs/decisoes.md` para eliminar qualquer divergência entre o texto explicativo, o código blindado e o diagrama final. |
| **Prompt enviado (texto literal)** | "revise novamente o decisoes.md para refletir exatamente as escolhas finais do código (campos privados e fluxos)" |
| **Contribuição recebida** | Ajuste na redação técnica e inclusão da seção específica detalhando o encadeamento assíncrono de `PublicadorEmprestimo` (rejeição antecipada de `DEVOLVIDO`, checagem de regularidade e `await` sequencial). |
| **Utilização no trabalho** | Aproveitada para deixar a documentação 100% sincronizada com a implementação final. |
| **Verificação realizada** | Leitura integral de `docs/decisoes.md` comparando cada afirmação com as classes de `src/legado.ts` e o diagrama UML. |
| **Elementos afetados** | `docs/decisoes.md`. |

## Interação 07 — Revisão geral e checklist final de todo o trabalho

| Campo | Registro do estudante |
|---|---|
| **Data** | 29/11/2026 |
| **Ferramenta utilizada** | Gemini |
| **Finalidade da consulta** | Realizar uma conferência final de consistência entre todos os artefatos do repositório (diagrama, código-fonte, suíte de testes e arquivos de documentação) antes do envio. |
| **Prompt enviado (texto literal)** | "gemini, faça uma revisão geral de todos os arquivos entregues (diagrama, legado.ts, legado.test.ts, decisoes.md e uso-ia.md) para garantir que tudo está certinho" |
| **Contribuição recebida** | Conferência cruzada entre os requisitos R01–R20, os resultados dos testes automatizados e a rastreabilidade documental exigida no enunciado. |
| **Utilização no trabalho** | Aproveitada como verificação final de qualidade antes de realizar o commit e push definitivos no repositório. |
| **Verificação realizada** | Execução final de `npm test` (21/21 testes aprovados) e conferência do status limpo dos arquivos versionados no Git. |
| **Elementos afetados** | Repositório completo (`src/`, `tests/`, `docs/`). |


Repita o bloco para cada interação relevante. Não inclua senhas, credenciais ou dados pessoais sensíveis. **Registrar uma interação não torna permitido um uso que contrarie as regras da seção 9.1.** O registro é declaratório e não substitui a defesa individual.
