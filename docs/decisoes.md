# Decisões Arquiteturais e de Refatoração — Sistema de Biblioteca

## 1. Diagnóstico do Código Legado e Problemas Resolvidos

Na versão inicial de `src/legado.ts` (registrada no histórico inicial do repositório Git), o domínio apresentava acoplamento alto, violação de encapsulamento e regras de negócio espalhadas:

* **Estruturas condicionais rígidas (`switch`):** O cálculo de prazos base dependia de condicionais explícitas por categoria e tipo de empréstimo (`EmprestimoBalcao`), violando o Princípio Aberto/Fechado (OCP).
* **Acoplamento direto com infraestrutura:** Serviços de verificação e persistência eram instanciados diretamente no fluxo principal (como `new ConsultaCadastro()`), dificultando testes unitários isolados e violando o Princípio da Inversão de Dependência (DIP).
* **Estado mutável e sem proteção de invariantes:** Atributos de empréstimos, acervos e vínculos podiam ser alterados externamente sem validação, permitindo estados inconsistentes (como emprestar exemplar já ocupado ou ultrapassar limites de renovação).

## 2. Encapsulamento e Proteção de Invariantes (R01–R13)

Para garantir a integridade do domínio tanto em tempo de compilação (TypeScript) quanto em tempo de execução (JavaScript/Node), foram adotadas as seguintes estratégias:

* **Campos privados reais (`#`) e imutabilidade (`readonly`):** Classes como `Exemplar` (`#filial`, `#emprestimoAtivo`), `Filial` (`#exemplares`), `Emprestimo` (`#estado`, `#renovacoes`, `#filial`, `#exemplar`, `#leitor`, `#atendente`, `#politica`), `PublicadorEmprestimo` e `CentralCirculacao` utilizam campos privados `#` do ECMAScript. Isso impede adulterações diretas em runtime (como `(emp as any).estado = 'DEVOLVIDO'`).
* **Identidade de instância vs. patrimônio (`contem` vs. `possui`):** `Filial` mantém `possui(patrimonio)` para consultas por código e `contem(exemplar)` para verificar referência exata (`includes`). Tanto `Exemplar.associarA` quanto `Emprestimo` exigem `filial.contem(exemplar)`, impedindo que um exemplar diferente com o mesmo patrimônio seja vinculado indevidamente.
* **Atomicidade na construção:** No construtor de `Emprestimo`, todas as pré-condições (entidades válidas, prazo-base inteiro positivo e pertencimento à filial) são verificadas antes de `exemplar.vincular(this)`. Em caso de falha, o exemplar permanece livre (`disponivel() === true`).
* **Registro da filial de origem:** `Emprestimo` mantém a associação privada `#filial` (`-filial` no diagrama UML) para preservar a rastreabilidade da unidade onde a operação foi aberta.
* **Proteção do histórico de renovações:** `Emprestimo.listarRenovacoes()` retorna uma cópia profundamente congelada com `Object.freeze`, impedindo mutação externa no array ou nos objetos de renovação.

## 3. Modelagem de `Renovacao`

A classe `Renovacao` é exportada publicamente (em conformidade com o diagrama UML 2.5.1) com atributos `readonly` (`numero` e `diasAdicionais`) e validação estrita no próprio construtor (`numero` inteiro de 1 a 2; `diasAdicionais` inteiro de 1 a 7). A criação de renovações no fluxo de empréstimo ocorre exclusivamente via `Emprestimo.renovar()`, que também garante o teto acumulado de 10 dias extras e bloqueia operações após a devolução.

## 4. Extensibilidade e Inversão de Dependência (OCP e DIP — R14–R16)

* **Padrão Strategy (`PoliticaPrazo`):** A regra de cálculo de prazo base foi extraída para a interface `PoliticaPrazo`, implementada por `PoliticaRegular` (14 dias comum / 17 docente) e `PoliticaRapido` (7 dias comum / 10 docente).
* **Extensão sem modificação:** Novas políticas de prazo podem ser injetadas em `Emprestimo` ou `CentralCirculacao.abrir` sem alterar nenhuma classe existente do núcleo de domínio.
* **Segregação de interfaces (ISP):** As dependências externas de publicação foram divididas em três contratos coesos e independentes: `VerificadorRegularidade`, `RepositorioEmprestimo` e `NotificadorLeitor`.

## 5. Fluxo Assíncrono de Publicação (R17–R20)

O método `PublicadorEmprestimo.publicar(emprestimo)` orquestra a publicação seguindo uma cadeia determinística de validações e efeitos assíncronos:

1. **Rejeição antecipada de empréstimo encerrado (R20):** Verifica `emprestimo.consultarEstado() !== 'ATIVO'` logo na entrada. Se estiver `'DEVOLVIDO'`, lança erro imediatamente antes de acionar qualquer colaborador externo.
2. **Extração de resumo e verificação de regularidade (R17–R18):** Gera o `ResumoRegistro` com `prazoDias` vigente (prazo base somado às renovações) e literal `estado: 'ATIVO'`. Em seguida, consulta `verificador.consultarRegularidade(matricula)`; se irregular, aborta com `Error('Leitor irregular')` sem persistir nem notificar.
3. **Sequenciamento assíncrono estrito e propagação de falhas (R19):** Executa `await repositorio.salvarRegistro(dados)` e **somente após a resolução dessa `Promise`** aciona `await notificador.enviarAviso(...)`. Caso o repositório ou o notificador rejeite a operação, a exceção é propagada integralmente ao chamador sem etapas posteriores indevidas.