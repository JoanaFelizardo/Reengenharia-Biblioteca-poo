# Diagnóstico SOLID e Decisões de Reengenharia

Este documento registra as violações arquiteturais identificadas no sistema legado (`src/legado.ts` e `docs/legado-completo.drawio`) e as decisões de projeto adotadas para atender aos contratos R01–R20.

## 1. Princípio da Responsabilidade Única (SRP)
* **Local e evidência:** Em `src/legado.ts`, `CentralCirculacao` concentra abertura de empréstimos (`abrir`), cálculo de regras de prazo (`calcularPrazo`) e orquestração externa (`publicar`). Além disso, `Exemplar.emprestado`, `Filial.exemplares`, `Emprestimo.estado`, `Emprestimo.renovacoes`, `Emprestimo.modalidade`, `Emprestimo.exemplar`, `Emprestimo.leitor`, `Emprestimo.atendente` e os campos de `Renovacao` são públicos e mutáveis, assim como os atributos `nome` e `titulo` das entidades.
* **Consequência:** Qualquer mudança nas regras de prazo ou de publicação exige alterar `CentralCirculacao`, e clientes externos podem corromper invariantes de disponibilidade, acervo ou histórico diretamente.
* **Decisão:** Extrair cálculo de prazos para `PoliticaPrazo` e publicação assíncrona para `PublicadorEmprestimo`. Tornar `nome`, `titulo` e `categoria` imutáveis (`{readOnly}`), proteger coleções/vínculos com papéis privados e expor `Emprestimo.resumo()` para evitar quebra de encapsulamento.

## 2. Princípio Aberto/Fechado (OCP)
* **Local e evidência:** `CentralCirculacao.calcularPrazo` utiliza um `switch` rígido sobre `modalidade` (`'REGULAR'` e `'RAPIDO'`) somado a um operador ternário fixo (`categoria === 'DOCENTE' ? 3 : 0`) fora do bloco condicional.
* **Consequência:** A regra de categoria fica acoplada ao cálculo centralizado, exigindo modificar `CentralCirculacao` para introduzir novas políticas ou variar prazos por categoria.
* **Decisão:** Definir a interface `PoliticaPrazo` (`calcularPrazoBase(categoria): number`), onde cada implementação carrega sua própria tabela (`PoliticaRegular`: 14/17 dias; `PoliticaRapido`: 7/10 dias), injetada polimorficamente no `Emprestimo` (R16).

## 3. Princípio da Substituição de Liskov (LSP)
* **Local e evidência:** A subclasse `EmprestimoBalcao` sobrescreve `Emprestimo.devolver(diasAtraso)` lançando `Error('Devolução em atraso proibida')` sempre que `diasAtraso > 0`.
* **Consequência:** O contrato R12 estabelece que devoluções com atraso inteiro positivo são válidas. Ao endurecer a pré-condição do supertipo, `EmprestimoBalcao` quebra a substituibilidade para clientes tipados como `Emprestimo`.
* **Decisão:** Remover `EmprestimoBalcao` e consolidar o comportamento único de devolução em `Emprestimo`, garantindo que `devolver` encerre a circulação e libere automaticamente a disponibilidade do exemplar (R07, R12).

## 4. Princípio da Segregação de Interfaces (ISP)
* **Local e evidência:** A interface `OperacoesBiblioteca` agrupa `consultarRegularidade`, `salvarRegistro` e `enviarAviso`. No legado, `ConsultaCadastro.salvarRegistro` e `enviarAviso` lançam `Error('Operação indisponível')`, e o mesmo ocorre nos métodos alheios de `ArquivoEmprestimos` e `MensageriaLeitor`.
* **Consequência:** Clientes e implementações são obrigados a depender de assinaturas não suportadas, mascarando falhas de contrato em tempo de execução.
* **Decisão:** Segregar `OperacoesBiblioteca` em três interfaces coesas: `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor`.

## 5. Princípio da Inversão de Dependência (DIP)
* **Local e evidência:** `CentralCirculacao` instancia diretamente classes concretas nos seus campos (`public consulta = new ConsultaCadastro()`, `public arquivo = new ArquivoEmprestimos()` e `public mensageria = new MensageriaLeitor()`).
* **Consequência:** Alto acoplamento com infraestrutura concreta, impedindo a substituição transparente por dublês de teste (`vi.fn()`) e acoplando o domínio a detalhes de persistência e mensageria.
* **Decisão:** Injetar as abstrações `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor` no construtor de `PublicadorEmprestimo`, ao qual `CentralCirculacao.publicar` apenas delega a execução.

## 6. Decisões Estruturais Complementares do Domínio
* **Disponibilidade como invariante derivada (R06, R07):** Removido o booleano mutável `emprestado` de `Exemplar`. O exemplar mantém associação privada `-emprestimoAtivo (0..1)` e `disponivel(): boolean` deriva do estado (`sem empréstimo ativo ou estado DEVOLVIDO`), impedindo liberação arbitrária.
* **Vínculo bidirecional `Exemplar ↔ Filial` (R04, R05):** `Filial` agrega `Exemplar` (`-exemplares`) e `Exemplar` guarda `-filial (0..1)`. `Filial.contem(exemplar)` compara identidade de instância, bloqueando inclusão em duas filiais simultâneas e abertura de empréstimo fora da filial.
* **Composição de `Renovacao` (R10):** `Renovacao` possui construtor com visibilidade de pacote (`~Renovacao`) e atributos `{readOnly}`, sendo instanciada exclusivamente por `Emprestimo.renovar` e exposta apenas por cópias imutáveis.