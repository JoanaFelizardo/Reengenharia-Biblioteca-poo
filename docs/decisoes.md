# Diagnóstico SOLID e Decisões de Reengenharia

Este documento registra as violações arquiteturiais identificadas no sistema legado (`src/legado.ts` e `docs/legado-completo.drawio`) e as decisões de projeto adotadas para atender os contratos R01-R20.

## 1. Princípio da Responsabilidade Única (SRP)
* **Local e Evidencia** A classe `CentralCirculacao` concentra três responsabilidades distintas: validação/abertura de empréstimos (`abrir`), cálculo de regras de prazo (`calcularPrazo`) e orquestração de comunicação externa (`publicar`). Além disso, `Emprestimo` e `Exemplar` expõem atributos públicos mutáveis (`estado`, `modalidade`, `emprestado`), delegando aos clientes a manutenção das invariantes.
* **Consequência:** Qualquer alteração nas regras de prazo ou no fluxo de notificação exige modificar `CentralCirculacao`, e códigos clientes podem adulterar o estado de circulação sem passar pelas regras de negócio.
* **Decisão:** Extrair o cálculo de prazos para a hierarquia `PoliticaPrazo` e a publicação assíncrona para `PublicadorEmprestimo`. Encapsular o estado interno de `Exemplar`, `Filial`, `Emprestimo` e `Renovacao` com atributos privados e operações de domínio atômicas.

## 2. Princípio Aberto/Fechado (OCP)
* **Local e Evidência:** O método `CentralCirculacao.calcularPrazo(modalidade, categoria)` seleciona prazos-base por meio de estruturas condicionais (`if/switch`) acopladas aos identificadores de modalidade (`REGULAR` e `RAPIDO`).
* **Consequência:** A introdução de uma nova modalidade de empréstimo exige alterar o código-fonte de `CentralCirculacao`, aumentando o risco de regressão em regras existentes.
* **Decisão:** Definir a interface `PoliticaPrazo` com o contrato `calcularPrazoBase(categoria: CategoriaLeitor): number`, isolando cada regra nas implementações `PoliticaRegular` e `PoliticaRapido`, injetadas polimorficamente no `Emprestimo`.

## 3. Princípio da Substituição de Liskov (LSP)
* **Local e Evidência:** A subclasse `EmprestimoBalcao` herda de `Emprestimo` e sobrescreve o método `devolver(diasAtraso)`, alterando pré-condições/pós-condições esperadas do tipo base (rejeitando cenários válidos de atraso previstos em R12 ou divergindo na liberação do exemplar).
* **Consequência:** Um cliente que manipula uma referência tipada como `Emprestimo` não pode substituir o objeto por `EmprestimoBalcao` sem quebrar invariantes de devolução.
* **Decisão:** Eliminar a subclasse `EmprestimoBalcao` e consolidar o comportamento único e consistente de devolução diretamente na classe `Emprestimo`.

## 4. Princípio da Segregação de Interfaces (ISP)
* **Local e Evidência:** A interface `OperacoesBiblioteca` agrupa três operações de naturezas distintas: `consultarRegularidade` (consulta síncrona), `salvarRegistro` (persistência assíncrona) e `enviarAviso` (notificação assíncrona). As classes `ConsultaCadastro`, `ArquivoEmprestimos` e `MensageriaLeitor` implementam essa mesma interface.
* **Consequência:** Cada colaborador concreto é forçado a implementar métodos alheios à sua responsabilidade (como `ConsultaCadastro` implementando `enviarAviso`), gerando métodos vazios ou exceções artificiais.
* **Decisão:** Segregar `OperacoesBiblioteca` em três interfaces coesas e específicas por papel: `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor`.

## 5. Princípio da Inversão de Dependência (DIP)
* **Local e Evidência:** `CentralCirculacao` mantém associações diretas com as classes concretas `ConsultaCadastro`, `ArquivoEmprestimos` e `MensageriaLeitor`, dependendo de detalhes de implementação em vez de abstrações.
* **Consequência:** Alto acoplamento com serviços externos, inviabilizando a substituição transparente por dublês de teste (`vi.fn()`) sem alterar ou instanciar classes concretas de infraestrutura.
* **Decisão:** Fazer `PublicadorEmprestimo` depender exclusivamente das interfaces `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor`, recebidas via injeção de dependência no construtor.