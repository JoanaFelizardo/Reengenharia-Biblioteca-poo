# Diagnóstico SOLID e Decisões de Reengenharia

Este documento registra as violações arquiteturiais identificadas no sistema legado (`src/legado.ts` e `docs/legado-completo.drawio`) e as decisões de projeto adotadas para atender os contratos R01-R20.

## 1. Princípio da Responsabilidade Única (SRP)
* **Local e Evidencia** A classe `CentralCirculacao` concentra três responsabilidades distintas: validação/abertura de empréstimos (`abrir`), cálculo de regras de prazo (`calcularPrazo`) e orquestração de comunicação externa (`publicar`). Além disso, `Emprestimo` e `Exemplar` expõem atributos públicos mutáveis (`estado`, `modalidade`, `emprestado`), delegando aos clientes a manutenção das invariantes.
* **Consequência:** Qualquer alteração nas regras de prazo ou no fluxo de notificação exige modificar `CentralCirculacao`, e códigos clientes podem adulterar o estado de circulação sem passar pelas regras de negócio.
* **Decisão:** Extrair o cálculo de prazos para a hierarquia `PoliticaPrazo` e a publicação assíncrona para `PublicadorEmprestimo`. Encapsular o estado interno de `Exemplar`, `Filial`, `Emprestimo` e `Renovacao` com atributos privados e operações de domínio atômicas.