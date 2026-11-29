# Sistema de Biblioteca Comunitária — Refatoração Orientada a Objetos (UML 2.5.1 + TypeScript)

Refatoração do módulo de circulação de biblioteca (`src/legado.ts`), aplicando princípios **SOLID**, encapsulamento estrito em tempo de compilação e execução (campos privados `#` do ECMAScript), polimorfismo de políticas de prazo e orquestração assíncrona de publicação de empréstimos (contratos **R01–R20**).

---

## Estrutura do Repositório

* **`src/legado.ts`**: Implementação refatorada do domínio (`Exemplar`, `Filial`, `Leitor`, `Atendente`, `Renovacao`, `Emprestimo`, `CentralCirculacao`, `PublicadorEmprestimo` e políticas de prazo).
* **`tests/legado.test.ts`**: Suíte de testes unitários com Vitest cobrindo os 20 contratos (**T01–T20**), proteção de estado em runtime (`#`) e sequenciamento assíncrono com `Promise` pendente.
* **`docs/diagrama-final.drawio` / `docs/diagrama-final.png` / `docs/diagrama-final.jpg`**: Diagrama de classes UML 2.5.1 sincronizado com o código final.
* **`docs/decisoes.md`**: Diagnóstico do legado e justificativas arquiteturais (encapsulamento, SOLID e fluxo assíncrono).
* **`docs/uso-ia.md`**: Registro declaratório e rastreabilidade do uso de IA generativa nas etapas permitidas.

---

## Principais Decisões de Arquitetura

* **Encapsulamento e Invariantes (R01–R13):** Atributos internos e colaboradores são protegidos com campos privados `#` e `readonly`. A integridade referencial entre `Filial`, `Exemplar` e `Emprestimo` é validada por identidade de instância (`contem(exemplar)`) e construção atômica.
* **Extensibilidade e Inversão de Dependência (OCP / DIP — R14–R16):** O cálculo de prazo-base foi desacoplado por meio da interface `PoliticaPrazo` (`PoliticaRegular` e `PoliticaRapido`), permitindo adicionar novas políticas sem modificar `Emprestimo` ou `CentralCirculacao`.
* **Segregação de Interfaces e Publicação Assíncrona (ISP — R17–R20):** `PublicadorEmprestimo` depende das interfaces `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor`, garantindo rejeição antecipada de empréstimos devolvidos, validação de regularidade e execução sequencial (`salvarRegistro` antes de `enviarAviso`) com propagação de falhas.
