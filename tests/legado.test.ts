import { describe, expect, it, vi } from 'vitest';
import {
  Atendente,
  CentralCirculacao,
  Emprestimo,
  Exemplar,
  Filial,
  Leitor,
  NotificadorLeitor,
  PoliticaPrazo,
  PoliticaRapido,
  PoliticaRegular,
  PublicadorEmprestimo,
  Renovacao,
  RepositorioEmprestimo,
  VerificadorRegularidade,
} from '../src/legado';



describe('Contratos R01–R04: Entidades e Filial', () => {
  // T01 (Caso Feliz): Criação válida de Filial, Exemplar e Atendente
  it('T01 (R01 - Caso Feliz): cria Filial, Exemplar e Atendente com dados válidos', () => {
    const filial = new Filial('F1', 'Biblioteca Central');
    const exemplar = new Exemplar('P1', 'Clean Code');
    const atendente = new Atendente('A1', 'Ana');

    expect(filial.codigo).toBe('F1');
    expect(filial.nome).toBe('Biblioteca Central');
    expect(exemplar.patrimonio).toBe('P1');
    expect(exemplar.titulo).toBe('Clean Code');
    expect(exemplar.disponivel()).toBe(true);
    expect(atendente.matricula).toBe('A1');
    expect(atendente.nome).toBe('Ana');
  });



  // T01 (Caso Triste): Validação de campos obrigatórios (não vazios e não compostos apenas por espaços)
  it('T01 (R01 - Caso Triste): rejeita entidades com identificadores ou nomes vazios', () => {
    expect(() => new Filial('', 'Central')).toThrow(RangeError);
    expect(() => new Filial('F1', '   ')).toThrow(RangeError);
    expect(() => new Exemplar('', 'Livro')).toThrow(RangeError);
    expect(() => new Exemplar('P1', '  ')).toThrow(RangeError);
    expect(() => new Atendente('', 'Ana')).toThrow(RangeError);
    expect(() => new Atendente('A1', '')).toThrow(RangeError);
  });



  // T02 (Caso Feliz): Criação válida de Leitor nas categorias permitidas ('COMUM' e 'DOCENTE')
  it('T02 (R02 - Caso Feliz): cria leitores válidos nas categorias COMUM e DOCENTE', () => {
    const comum = new Leitor('M1', 'Bia', 'COMUM');
    const docente = new Leitor('M2', 'Carlos', 'DOCENTE');

    expect(comum.matricula).toBe('M1');
    expect(comum.nome).toBe('Bia');
    expect(comum.categoria).toBe('COMUM');
    expect(docente.categoria).toBe('DOCENTE');
  });



  // T02 (Caso Triste): Validação de leitor e domínio fechado de categorias ('COMUM' | 'DOCENTE')
  it('T02 (R02 - Caso Triste): rejeita leitor inválido ou categoria fora do domínio', () => {
    expect(() => new Leitor('', 'Bia', 'COMUM')).toThrow(RangeError);
    expect(() => new Leitor('M1', '', 'COMUM')).toThrow(RangeError);
    expect(() => new Leitor('M1', 'Bia', 'VIP' as any)).toThrow(RangeError);
  });



  // T03 (Caso Feliz): Ciclo de vida independente (agregação) entre Filial e Exemplar
  it('T03 (R03 - Caso Feliz): inclui, consulta e retira Exemplar mantendo sua independência', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Clean Code');

    f1.incluir(x1);
    expect(f1.possui('P1')).toBe(true);
    expect(f1.consultar('P1')).toBe(x1);
    expect(f1.quantidade()).toBe(1);

    // Ao retirar da filial, a instância do exemplar continua existindo e disponível
    const retirado = f1.retirar('P1');
    expect(retirado).toBe(x1);
    expect(f1.possui('P1')).toBe(false);
    expect(f1.quantidade()).toBe(0);
    expect(x1.disponivel()).toBe(true);
  });



  // T03 (Caso Triste): Operações inválidas de inclusão e retirada na Filial
  it('T03 (R03 - Caso Triste): rejeita retirada de patrimônio inexistente ou inclusão inválida', () => {
    const f1 = new Filial('F1', 'Central');

    expect(f1.consultar('INEXISTENTE')).toBeUndefined();
    expect(() => f1.retirar('INEXISTENTE')).toThrow();
    expect(() => f1.incluir(null as any)).toThrow(TypeError);
  });



  // T04 (Caso Feliz): Inclusão de exemplares distintos e transferência entre filiais após retirada
  it('T04 (R04 - Caso Feliz): permite patrimônios distintos na filial e transferência após retirada', () => {
    const f1 = new Filial('F1', 'Central');
    const f2 = new Filial('F2', 'Norte');
    const x1 = new Exemplar('P1', 'Clean Code');
    const x2 = new Exemplar('P2', 'Refactoring');

    f1.incluir(x1);
    f1.incluir(x2);
    expect(f1.quantidade()).toBe(2);

    // Após retirar da f1, o mesmo exemplar pode ser incluído na f2
    f1.retirar('P1');
    f2.incluir(x1);
    expect(f2.contem(x1)).toBe(true);
  });



  // T04 (Caso Triste): Unicidade de patrimônio na filial e exclusividade de instância entre filiais
  it('T04 (R04 - Caso Triste): bloqueia patrimônio duplicado na filial e mesma instância em duas filiais', () => {
    const f1 = new Filial('F1', 'Central');
    const f2 = new Filial('F2', 'Norte');
    const x1 = new Exemplar('P1', 'Clean Code');
    const cloneMesmoPatrimonio = new Exemplar('P1', 'Clean Code');

    f1.incluir(x1);
    // contem verifica identidade de referência (===), não apenas o código de patrimônio
    expect(f1.contem(x1)).toBe(true);
    expect(f1.contem(cloneMesmoPatrimonio)).toBe(false);

    // Não permite outro exemplar com mesmo patrimônio na mesma filial
    expect(() => f1.incluir(cloneMesmoPatrimonio)).toThrow();
    // Não permite a mesma instância de exemplar em duas filiais simultaneamente
    expect(() => f2.incluir(x1)).toThrow();
  });
});



describe('Contratos R05–R08: Abertura e Disponibilidade', () => {
  // T05 (Caso Feliz): Abertura bem-sucedida quando o exemplar pertence à filial informada
  it('T05 (R05 - Caso Feliz): abre empréstimo quando o exemplar pertence à filial', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'DDD');
    f1.incluir(x1);

    const emp = new Emprestimo(
      'E1',
      f1,
      x1,
      new Leitor('L1', 'Carlos', 'COMUM'),
      new Atendente('A1', 'Dora'),
      new PoliticaRegular()
    );

    expect(emp.codigo).toBe('E1');
    expect(emp.consultarEstado()).toBe('ATIVO');
    expect(emp.exemplarEmprestado).toBe(x1);
  });



  // T05 (Caso Triste): O exemplar precisa pertencer à filial informada na abertura
  it('T05 (R05 - Caso Triste): exige que o exemplar pertença à filial na abertura do empréstimo', () => {
    const f1 = new Filial('F1', 'Central');
    const f2 = new Filial('F2', 'Norte');
    const x1 = new Exemplar('P1', 'DDD');
    f1.incluir(x1);

    expect(
      () =>
        new Emprestimo(
          'E1',
          f2,
          x1,
          new Leitor('L1', 'Carlos', 'COMUM'),
          new Atendente('A1', 'Dora'),
          new PoliticaRegular()
        )
    ).toThrow();
  });



  // T06 (Caso Feliz): Abertura normal pela CentralCirculacao marca o exemplar como indisponível
  it('T06 (R06 - Caso Feliz): abre empréstimo válido via Central.abrir e atualiza disponibilidade', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'DDD');
    f1.incluir(x1);

    const central = new CentralCirculacao();
    const emp = central.abrir(
      f1,
      'E1',
      'P1',
      new Leitor('L1', 'Carlos', 'COMUM'),
      new Atendente('A1', 'Dora'),
      new PoliticaRegular()
    );

    expect(emp.consultarEstado()).toBe('ATIVO');
    expect(x1.disponivel()).toBe(false);
  });



  // T06 (Caso Triste): Bloqueio de empréstimo simultâneo tanto pelo construtor quanto pela CentralCirculacao
  it('T06 (R06 - Caso Triste): impede empréstimo simultâneo pelo construtor e por Central.abrir', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'DDD');
    f1.incluir(x1);

    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    const politica = new PoliticaRegular();
    const central = new CentralCirculacao();

    central.abrir(f1, 'E1', 'P1', leitor, atendente, politica);
    expect(x1.disponivel()).toBe(false);

    // Tentativas subsequentes devem falhar pelas duas vias públicas
    expect(() => new Emprestimo('E2', f1, x1, leitor, atendente, politica)).toThrow();
    expect(() => central.abrir(f1, 'E3', 'P1', leitor, atendente, politica)).toThrow();
    expect(() => central.abrir(f1, 'E4', 'INEXISTENTE', leitor, atendente, politica)).toThrow();
  });



  // T07 (Caso Feliz): Ciclo completo de empréstimo, devolução, novo empréstimo e retirada do acervo
  it('T07 (R07 - Caso Feliz): libera exemplar após devolução permitindo reempréstimo e retirada', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Refactoring');
    f1.incluir(x1);

    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    const politica = new PoliticaRegular();

    const emp1 = new Emprestimo('E1', f1, x1, leitor, atendente, politica);
    emp1.devolver(0);
    expect(x1.disponivel()).toBe(true);

    // Permite novo empréstimo da mesma instância
    const emp2 = new Emprestimo('E2', f1, x1, leitor, atendente, politica);
    expect(x1.disponivel()).toBe(false);
    emp2.devolver(1);

    // Após devolvido, pode ser retirado do acervo da filial
    expect(f1.retirar('P1')).toBe(x1);
  });



  // T07 (Caso Triste): Bloqueio de retirada enquanto o exemplar estiver emprestado
  it('T07 (R07 - Caso Triste): bloqueia retirada do exemplar da filial enquanto estiver emprestado', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Refactoring');
    f1.incluir(x1);

    new Emprestimo(
      'E1',
      f1,
      x1,
      new Leitor('L1', 'Carlos', 'COMUM'),
      new Atendente('A1', 'Dora'),
      new PoliticaRegular()
    );

    expect(() => f1.retirar('P1')).toThrow();
  });



  // T08 (Caso Feliz): Construção válida vincula o empréstimo ao exemplar corretamente
  it('T08 (R08 - Caso Feliz): vincula o exemplar ao empréstimo apenas quando todos os dados são válidos', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Patterns');
    f1.incluir(x1);

    const emp = new Emprestimo(
      'E1',
      f1,
      x1,
      new Leitor('L1', 'Carlos', 'COMUM'),
      new Atendente('A1', 'Dora'),
      new PoliticaRegular()
    );

    expect(emp.prazoVigente()).toBe(14);
    expect(x1.disponivel()).toBe(false);
  });



  // T08 (Caso Triste): Atomicidade na construção — falha de validação não deixa efeito colateral no exemplar
  it('T08 (R08 - Caso Triste): falha na validação do construtor não altera disponibilidade do exemplar', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Patterns');
    f1.incluir(x1);

    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    const politica = new PoliticaRegular();

    expect(() => new Emprestimo('', f1, x1, leitor, atendente, politica)).toThrow();
    expect(() => new Emprestimo('E1', f1, x1, null as any, atendente, politica)).toThrow();
    expect(() => new Emprestimo('E1', f1, x1, leitor, null as any, politica)).toThrow();
    expect(() => new Emprestimo('E1', f1, x1, leitor, atendente, null as any)).toThrow();

    expect(x1.disponivel()).toBe(true);
  });
});



describe('Contratos R09–R13: Renovações, Histórico e Devolução', () => {
  function criarEmprestimoBase() {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Clean Architecture');
    f1.incluir(x1);
    const emp = new Emprestimo(
      'E1',
      f1,
      x1,
      new Leitor('L1', 'Carlos', 'COMUM'),
      new Atendente('A1', 'Dora'),
      new PoliticaRegular()
    );
    return { f1, x1, emp };
  }



  // T09 (Caso Feliz): Renovações dentro do limite (até 2 vezes e até 10 dias acumulados)
  it('T09 (R09 - Caso Feliz): permite até 2 renovações respeitando o limite de 1 a 7 dias e teto de 10 dias', () => {
    const { emp } = criarEmprestimoBase();

    emp.renovar(6);
    expect(emp.prazoVigente()).toBe(20);

    emp.renovar(4);
    expect(emp.prazoVigente()).toBe(24);
    expect(emp.listarRenovacoes()).toEqual([
      { numero: 1, diasAdicionais: 6 },
      { numero: 2, diasAdicionais: 4 },
    ]);
  });



  // T09 (Caso Triste): Regras de quantidade máxima (2 renovações) e teto acumulado (10 dias extras)
  it('T09 (R09 - Caso Triste): bloqueia renovações acima de 2 vezes ou que excedam o teto de 10 dias', () => {
    const { emp } = criarEmprestimoBase();

    // Validação direta da classe de valor Renovacao
    expect(() => new Renovacao(0, 5)).toThrow(RangeError);
    expect(() => new Renovacao(3, 5)).toThrow(RangeError);
    expect(() => new Renovacao(1, 0)).toThrow(RangeError);
    expect(() => new Renovacao(1, 8)).toThrow(RangeError);

    emp.renovar(6);

    // 6 + 5 = 11 dias extras -> ultrapassa o teto de 10 dias
    expect(() => emp.renovar(5)).toThrow();

    // Completa a 2ª renovação válida e tenta uma 3ª
    emp.renovar(4);
    expect(() => emp.renovar(1)).toThrow();
  });



  // T10 (Caso Feliz): Consulta limpa e ordenada do histórico de renovações
  it('T10 (R10 - Caso Feliz): retorna lista ordenada e imutável com o histórico das renovações realizadas', () => {
    const { emp } = criarEmprestimoBase();
    expect(emp.listarRenovacoes()).toEqual([]);

    emp.renovar(1);
    emp.renovar(7);

    expect(emp.listarRenovacoes()).toEqual([
      { numero: 1, diasAdicionais: 1 },
      { numero: 2, diasAdicionais: 7 },
    ]);
  });



  // T10 (Caso Triste): Encapsulamento do histórico retornado por listarRenovacoes()
  it('T10 (R10 - Caso Triste): protege o histórico de renovações contra mutação externa', () => {
    const { emp } = criarEmprestimoBase();
    emp.renovar(3);

    const historico = emp.listarRenovacoes();

    // Nem o array nem os objetos internos podem ser alterados por quem consulta
    expect(() => (historico as any).push({ numero: 2, diasAdicionais: 2 })).toThrow();
    expect(() => {
      (historico[0] as any).diasAdicionais = 99;
    }).toThrow();
    expect(emp.listarRenovacoes()).toEqual([{ numero: 1, diasAdicionais: 3 }]);
  });



  // T11 (Caso Feliz): Renovações nos valores-limite exatos (1 dia e 7 dias)
  it('T11 (R11 - Caso Feliz): aceita renovações nos limites exatos de 1 dia e 7 dias', () => {
    const { emp } = criarEmprestimoBase();

    emp.renovar(1);
    emp.renovar(7);

    expect(emp.prazoVigente()).toBe(22);
    expect(emp.listarRenovacoes()).toHaveLength(2);
  });



  // T11 (Caso Triste): Rejeição de valores inválidos sem corromper prazo ou histórico
  it('T11 (R11 - Caso Triste): rejeita dias inválidos na renovação preservando prazo e histórico', () => {
    const { emp } = criarEmprestimoBase();
    emp.renovar(3);

    expect(() => emp.renovar(0)).toThrow(RangeError);
    expect(() => emp.renovar(-1)).toThrow(RangeError);
    expect(() => emp.renovar(1.5)).toThrow(RangeError);
    expect(() => emp.renovar(8)).toThrow(RangeError);

    expect(emp.prazoVigente()).toBe(17);
    expect(emp.listarRenovacoes()).toHaveLength(1);
  });



  // T12 (Caso Feliz): Devolução sem atraso (0) e com atraso inteiro positivo
  it('T12 (R12 - Caso Feliz): conclui devolução com atraso 0 ou inteiro positivo e libera exemplar', () => {
    const { x1, emp } = criarEmprestimoBase();

    emp.devolver(0);
    expect(emp.consultarEstado()).toBe('DEVOLVIDO');
    expect(x1.disponivel()).toBe(true);
  });



  // T12 (Caso Triste): Validação de diasAtraso na devolução
  it('T12 (R12 - Caso Triste): rejeita atrasos negativos ou não inteiros sem liberar exemplar', () => {
    const { x1, emp } = criarEmprestimoBase();

    expect(() => emp.devolver(-1)).toThrow(RangeError);
    expect(() => emp.devolver(1.5)).toThrow(RangeError);
    expect(emp.consultarEstado()).toBe('ATIVO');
    expect(x1.disponivel()).toBe(false);
  });



  // T13 (Caso Feliz): Fluxo normal de renovar enquanto ativo e depois encerrar com devolução
  it('T13 (R13 - Caso Feliz): permite renovar enquanto ativo e encerra corretamente ao devolver', () => {
    const { emp } = criarEmprestimoBase();

    emp.renovar(2);
    expect(emp.prazoVigente()).toBe(16);

    emp.devolver(3);
    expect(emp.consultarEstado()).toBe('DEVOLVIDO');
    expect(emp.prazoVigente()).toBe(16);
  });



  // T13 (Caso Triste): Imutabilidade após encerramento ('DEVOLVIDO')
  it('T13 (R13 - Caso Triste): bloqueia renovar e devolver após estado DEVOLVIDO sem alterar estado', () => {
    const { emp } = criarEmprestimoBase();
    emp.renovar(2);
    emp.devolver(0);

    expect(() => emp.renovar(2)).toThrow();
    expect(() => emp.devolver(0)).toThrow();
    expect(emp.prazoVigente()).toBe(16);
    expect(emp.listarRenovacoes()).toHaveLength(1);
  });



  // Proteção em runtime com campos privados reais (#)
  it('Encapsulamento em runtime (#): impede adulteração direta de campos privados', () => {
    const { emp } = criarEmprestimoBase();
    expect('#estado' in emp).toBe(false);
    expect((emp as any).estado).toBeUndefined();
  });
});



describe('Contratos R14–R16: Políticas de Prazo (OCP/DIP)', () => {
  // T14 e T15 (Caso Feliz): Estratégias concretas Regular (14/17) e Rápido (7/10)
  it('T14/T15 (R14/R15 - Caso Feliz): PoliticaRegular (14/17) e PoliticaRapido (7/10) calculam prazos por categoria', () => {
    const regular = new PoliticaRegular();
    const rapido = new PoliticaRapido();

    expect(regular.calcularPrazoBase('COMUM')).toBe(14);
    expect(regular.calcularPrazoBase('DOCENTE')).toBe(17);
    expect(rapido.calcularPrazoBase('COMUM')).toBe(7);
    expect(rapido.calcularPrazoBase('DOCENTE')).toBe(10);
  });



  // T14 e T15 (Caso Triste): Rejeição de categoria inválida nas políticas
  it('T14/T15 (R14/R15 - Caso Triste): rejeita categoria inválida ao calcular prazo base', () => {
    const regular = new PoliticaRegular();
    const rapido = new PoliticaRapido();

    expect(() => regular.calcularPrazoBase('INVALIDA' as any)).toThrow(RangeError);
    expect(() => rapido.calcularPrazoBase('INVALIDA' as any)).toThrow(RangeError);
  });



  // T16 (Caso Feliz): Princípio Aberto/Fechado (OCP) — nova política injetada sem modificar Emprestimo ou Central
  it('T16 (R16 - Caso Feliz): aceita nova política polimórfica sem alterar Emprestimo ou CentralCirculacao', () => {
    const politicaEstendida: PoliticaPrazo = {
      calcularPrazoBase: () => 21,
    };

    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Compilers');
    f1.incluir(x1);

    const central = new CentralCirculacao();
    const emp = central.abrir(
      f1,
      'E20',
      'P1',
      new Leitor('L1', 'Ana', 'COMUM'),
      new Atendente('A1', 'Beto'),
      politicaEstendida
    );
    expect(emp.prazoVigente()).toBe(21);
  });



  // T16 (Caso Triste): Rejeição de política customizada que retorne prazo inválido (0 ou negativo)
  it('T16 (R16 - Caso Triste): rejeita política polimórfica que retorne prazo inválido', () => {
    const politicaQuebrada: PoliticaPrazo = {
      calcularPrazoBase: () => 0,
    };

    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Compilers');
    f1.incluir(x1);

    const central = new CentralCirculacao();
    expect(() =>
      central.abrir(
        f1,
        'E21',
        'P1',
        new Leitor('L1', 'Ana', 'COMUM'),
        new Atendente('A1', 'Beto'),
        politicaQuebrada
      )
    ).toThrow(RangeError);
    expect(x1.disponivel()).toBe(true);
  });
});



describe('Contratos R17–R20: Publicação Assíncrona e Segregação', () => {
  function criarCenario() {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Sistemas Distribuídos');
    f1.incluir(x1);

    const verificador: VerificadorRegularidade = {
      consultarRegularidade: vi.fn(() => true),
    };
    const repositorio: RepositorioEmprestimo = {
      salvarRegistro: vi.fn(async () => {}),
    };
    const notificador: NotificadorLeitor = {
      enviarAviso: vi.fn(async () => {}),
    };

    const publicador = new PublicadorEmprestimo(verificador, repositorio, notificador);
    const central = new CentralCirculacao(publicador);
    const emp = central.abrir(
      f1,
      'E100',
      'P1',
      new Leitor('M99', 'Marina', 'DOCENTE'),
      new Atendente('A1', 'João'),
      new PoliticaRapido()
    );

    return { central, emp, verificador, repositorio, notificador };
  }



  // T17 (Caso Feliz): Leitor regular passa na verificação, salva e recebe aviso
  it('T17 (R17 - Caso Feliz): publica normalmente quando leitor está regular', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();

    await central.publicar(emp);

    expect(verificador.consultarRegularidade).toHaveBeenCalledWith('M99');
    expect(repositorio.salvarRegistro).toHaveBeenCalledTimes(1);
    expect(notificador.enviarAviso).toHaveBeenCalledTimes(1);
  });



  // T17 (Caso Triste): Leitor irregular aborta publicação antes de persistir ou notificar
  it('T17 (R17 - Caso Triste): bloqueia publicação se leitor estiver irregular sem salvar nem avisar', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    vi.mocked(verificador.consultarRegularidade).mockReturnValue(false);

    await expect(central.publicar(emp)).rejects.toThrow('Leitor irregular');
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });



  // T18 (Caso Feliz): O resumo salvo reflete o prazo vigente (base + renovações) e estado literal 'ATIVO'
  it('T18 (R18 - Caso Feliz): envia resumo com prazo vigente atualizado após renovações', async () => {
    const { central, emp, repositorio } = criarCenario();
    emp.renovar(5); // 10 (Docente Rápido) + 5 = 15 dias

    await central.publicar(emp);

    expect(repositorio.salvarRegistro).toHaveBeenCalledWith({
      codigo: 'E100',
      patrimonio: 'P1',
      matricula: 'M99',
      prazoDias: 15,
      estado: 'ATIVO',
    });
  });



  // T19 (Caso Feliz - Ordem assíncrona estrita): garante via Promise pendente que o aviso só dispara após salvarRegistro resolver
  it('T19 (R19 - Caso Feliz): aguarda salvamento concluir antes de disparar envio de aviso', async () => {
    const { central, emp, repositorio, notificador } = criarCenario();
    let concluirSalvamento!: () => void;
    vi.mocked(repositorio.salvarRegistro).mockImplementation(
      () =>
        new Promise<void>(resolve => {
          concluirSalvamento = resolve;
        })
    );

    const promessaPublicacao = central.publicar(emp);
    await Promise.resolve();
    await Promise.resolve();

    // Enquanto salvarRegistro não resolve, enviarAviso NÃO pode ter sido chamado
    expect(notificador.enviarAviso).not.toHaveBeenCalled();

    concluirSalvamento();
    await promessaPublicacao;

    expect(notificador.enviarAviso).toHaveBeenCalledTimes(1);
    expect(notificador.enviarAviso).toHaveBeenCalledWith(
      'M99',
      'Empréstimo E100: prazo de 10 dias.'
    );
  });



  // T19 (Caso Triste): Propagação de erros tanto do repositório quanto do notificador
  it('T19 (R19 - Caso Triste): propaga falha de salvamento e falha de notificação', async () => {
    const { central, emp, repositorio, notificador } = criarCenario();

    vi.mocked(repositorio.salvarRegistro).mockRejectedValueOnce(new Error('Erro no repositório'));
    await expect(central.publicar(emp)).rejects.toThrow('Erro no repositório');
    expect(notificador.enviarAviso).not.toHaveBeenCalled();

    vi.mocked(notificador.enviarAviso).mockRejectedValueOnce(new Error('Erro na mensageria'));
    await expect(central.publicar(emp)).rejects.toThrow('Erro na mensageria');
  });



  // T20 (Caso Feliz): Empréstimo ativo é publicado com sucesso pela CentralCirculacao
  it('T20 (R20 - Caso Feliz): permite publicar empréstimo enquanto estado for ATIVO', async () => {
    const { central, emp, notificador } = criarCenario();

    expect(emp.consultarEstado()).toBe('ATIVO');
    await expect(central.publicar(emp)).resolves.toBeUndefined();
    expect(notificador.enviarAviso).toHaveBeenCalledTimes(1);
  });



  // T20 (Caso Triste): Empréstimo já devolvido é barrado imediatamente antes de qualquer chamada externa
  it('T20 (R20 - Caso Triste): rejeita empréstimo devolvido antes de acionar qualquer colaborador', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    emp.devolver(0);

    await expect(central.publicar(emp)).rejects.toThrow('Empréstimo devolvido não pode ser publicado');
    expect(verificador.consultarRegularidade).not.toHaveBeenCalled();
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });
});