# Avaliação Prática Integradora de POO — Biblioteca Comunitária

**Material da avaliação prática integradora — Biblioteca Comunitária.**

Trabalho **individual**, com prazo de **duas semanas** e entrega única. Todos os requisitos R01–R20 e cenários T01–T20 são conhecidos desde o início. Não haverá liberação de novo requisito.

## Material fornecido

- `AVALIACAO_BIBLIOTECA.pdf`: enunciado completo e autoexplicativo, incluindo contratos, exemplos, testes, rubrica, defesa individual, registro de IA e diagrama do legado em página A3.
- `src/legado.ts`: código legado intencionalmente problemático.
- `tests/legado.test.ts`: quatro testes de caracterização de comportamentos válidos.
- `docs/legado-completo.drawio`: **diagrama integrado e editável** UML; também há versões `.svg` e `.png`.
- `docs/uso-ia.md`: declaração obrigatória e ficha de registro de prompts, caso tenha utilizado IA generativa.
- `package.json` e `tsconfig.json`: configuração TypeScript e Vitest.

## Comandos

```bash
npm install
npm run typecheck
npm test
```

A implementação final poderá alterar a organização do código e os nomes de classes, respeitando os contratos do enunciado. As quatro caracterizações iniciais são apenas o ponto de partida; os cenários T01–T20 exigem evidências complementares.

O pacote **não contém o gabarito**. O PDF não permite seleção/cópia convencional de texto, mas o diagrama `.drawio` pode ser editado e ampliado.

## Observações sobre os contratos de circulação

Na solução, **qualquer forma pública de abrir um empréstimo** deverá preservar vínculo do exemplar com a filial, exclusividade da circulação e ausência de alterações parciais. Os requisitos R05–R08 devem ser satisfeitos independentemente das operações públicas utilizadas. Consulte o enunciado para os critérios de aceitação.

A estrutura e as assinaturas do código legado não precisam ser mantidas. Se os testes iniciais dependerem de campos públicos retirados na refatoração, atualize-os para observar os mesmos comportamentos válidos por operações públicas.

## Pertencimento ao acervo

O número de patrimônio deve ser único **dentro de cada filial**, sem exigência de cadastro global: dois objetos `Exemplar` distintos podem ter o mesmo número em filiais diferentes. Entretanto, a **mesma instância física** não pode integrar dois acervos simultaneamente. Após retirada válida de um exemplar livre, ele poderá ser incluído em outra filial se não houver duplicidade de patrimônio nesse destino. Não é necessário desenvolver um módulo de transferências; consulte R04 e T04.
