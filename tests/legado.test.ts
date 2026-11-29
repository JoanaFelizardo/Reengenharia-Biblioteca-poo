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
  // T01: Validação de campos obrigatórios (não vazios e não compostos apenas por espaços)
  it('T01 (R01): rejeita entidades com identificadores ou nomes vazios', () => {
    expect(() => new Filial('', 'Central')).toThrow(RangeError);
    expect(() => new Filial('F1', '   ')).toThrow(RangeError);
    expect(() => new Exemplar('', 'Livro')).toThrow(RangeError);
    expect(() => new Exemplar('P1', '  ')).toThrow(RangeError);
    expect(() => new Atendente('', 'Ana')).toThrow(RangeError);
    expect(() => new Atendente('A1', '')).toThrow(RangeError);
  });



  // T02: Validação de leitor e domínio fechado de categorias ('COMUM' | 'DOCENTE')
  it('T02 (R02): rejeita leitor inválido ou categoria fora do domínio', () => {
    expect(() => new Leitor('', 'Bia', 'COMUM')).toThrow(RangeError);
    expect(() => new Leitor('M1', '', 'COMUM')).toThrow(RangeError);
    expect(() => new Leitor('M1', 'Bia', 'VIP' as any)).toThrow(RangeError);
  });



  // T03: Ciclo de vida independente (agregação) entre Filial e Exemplar
  it('T03 (R03): mantém independência de Exemplar ao incluir e retirar da Filial', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Clean Code');

    f1.incluir(x1);
    expect(f1.consultar('P1')).toBe(x1);
    expect(f1.quantidade()).toBe(1);

    // Ao retirar da filial, a instância do exemplar continua existindo e disponível
    const retirado = f1.retirar('P1');
    expect(retirado).toBe(x1);
    expect(f1.quantidade()).toBe(0);
    expect(x1.disponivel()).toBe(true);
  });



  // T04: Unicidade de patrimônio na filial e exclusividade de instância entre filiais
  it('T04 (R04): bloqueia patrimônio duplicado na filial e mesma instância em duas filiais', () => {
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
  // T05: O exemplar precisa pertencer à filial informada na abertura
  it('T05 (R05): exige que o exemplar pertença à filial na abertura do empréstimo', () => {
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



  // T06: Bloqueio de empréstimo simultâneo tanto pelo construtor quanto pela CentralCirculacao
  it('T06 (R06): impede empréstimo simultâneo pelo construtor e por Central.abrir', () => {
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
  });



  // T07: Bloqueio de retirada enquanto emprestado e liberação completa após devolução
  it('T07 (R07): bloqueia retirada enquanto emprestado e permite retirada e reempréstimo após devolver', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Refactoring');
    f1.incluir(x1);

    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    const politica = new PoliticaRegular();

    const emp1 = new Emprestimo('E1', f1, x1, leitor, atendente, politica);
    expect(() => f1.retirar('P1')).toThrow();

    // A devolução muda o estado do empréstimo e o exemplar volta a ficar disponível automaticamente
    emp1.devolver(0);
    expect(x1.disponivel()).toBe(true);

    // Permite novo empréstimo da mesma instância
    const emp2 = new Emprestimo('E2', f1, x1, leitor, atendente, politica);
    expect(x1.disponivel()).toBe(false);
    emp2.devolver(1);

    // Após devolvido, pode ser retirado do acervo da filial
    expect(f1.retirar('P1')).toBe(x1);
  });



  // T08: Atomicidade na construção — falha de validação não deixa efeito colateral no exemplar
  it('T08 (R08): falha na validação do construtor não altera disponibilidade do exemplar', () => {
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



  // T09: Regras de quantidade máxima (2 renovações) e teto acumulado (10 dias extras)
  it('T09 (R09): limita renovações a no máximo 2 vezes e teto acumulado de 10 dias', () => {
    const { emp } = criarEmprestimoBase();

    // Validação direta da classe de valor Renovacao
    expect(() => new Renovacao(0, 5)).toThrow(RangeError);
    expect(() => new Renovacao(3, 5)).toThrow(RangeError);
    expect(() => new Renovacao(1, 0)).toThrow(RangeError);
    expect(() => new Renovacao(1, 8)).toThrow(RangeError);

    emp.renovar(6);
    expect(emp.prazoVigente()).toBe(20);

    // 6 + 5 = 11 dias extras -> ultrapassa o teto de 10 dias
    expect(() => emp.renovar(5)).toThrow();

    // 6 + 4 = 10 dias extras -> permitido
    emp.renovar(4);
    expect(emp.prazoVigente()).toBe(24);

    // 3ª renovação bloqueada mesmo com 1 dia
    expect(() => emp.renovar(1)).toThrow();
  });



  // T10: Encapsulamento do histórico retornado por listarRenovacoes()
  it('T10 (R10): protege o histórico de renovações contra mutação externa', () => {
    const { emp } = criarEmprestimoBase();
    emp.renovar(3);

    const historico = emp.listarRenovacoes();
    expect(historico).toEqual([{ numero: 1, diasAdicionais: 3 }]);

    // Nem o array nem os objetos internos podem ser alterados por quem consulta
    expect(() => (historico as any).push({ numero: 2, diasAdicionais: 2 })).toThrow();
    expect(() => {
      (historico[0] as any).diasAdicionais = 99;
    }).toThrow();
    expect(emp.listarRenovacoes()).toEqual([{ numero: 1, diasAdicionais: 3 }]);
  });



  // T11: Rejeição de valores inválidos sem corromper prazo ou histórico
  it('T11 (R11): rejeita dias inválidos na renovação preservando prazo e histórico', () => {
    const { emp } = criarEmprestimoBase();
    emp.renovar(3);

    expect(() => emp.renovar(0)).toThrow(RangeError);
    expect(() => emp.renovar(-1)).toThrow(RangeError);
    expect(() => emp.renovar(1.5)).toThrow(RangeError);
    expect(() => emp.renovar(8)).toThrow(RangeError);

    expect(emp.prazoVigente()).toBe(17);
    expect(emp.listarRenovacoes()).toHaveLength(1);
  });



  // T12: Validação de diasAtraso na devolução
  it('T12 (R12): aceita devolução com atraso inteiro >= 0 e rejeita atrasos inválidos sem liberar exemplar', () => {
    const { x1, emp } = criarEmprestimoBase();

    expect(() => emp.devolver(-1)).toThrow(RangeError);
    expect(() => emp.devolver(1.5)).toThrow(RangeError);
    expect(x1.disponivel()).toBe(false);

    emp.devolver(4);
    expect(emp.consultarEstado()).toBe('DEVOLVIDO');
    expect(x1.disponivel()).toBe(true);
  });



  // T13: Imutabilidade após encerramento ('DEVOLVIDO')
  it('T13 (R13): bloqueia renovar e devolver após estado DEVOLVIDO sem alterar estado', () => {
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
  // T14 e T15: Estratégias concretas Regular (14/17) e Rápido (7/10)
  it('T14/T15 (R14/R15): PoliticaRegular (14/17) e PoliticaRapido (7/10) calculam prazos por categoria', () => {
    const regular = new PoliticaRegular();
    const rapido = new PoliticaRapido();

    expect(regular.calcularPrazoBase('COMUM')).toBe(14);
    expect(regular.calcularPrazoBase('DOCENTE')).toBe(17);
    expect(rapido.calcularPrazoBase('COMUM')).toBe(7);
    expect(rapido.calcularPrazoBase('DOCENTE')).toBe(10);
    expect(() => regular.calcularPrazoBase('INVALIDA' as any)).toThrow(RangeError);
  });



  // T16: Princípio Aberto/Fechado (OCP) — nova política injetada sem modificar Emprestimo ou Central
  it('T16 (R16): aceita nova política polimórfica sem alterar Emprestimo ou CentralCirculacao', () => {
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



  // T17: Leitor irregular aborta publicação antes de persistir ou notificar
  it('T17 (R17): bloqueia publicação se leitor estiver irregular sem salvar nem avisar', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    vi.mocked(verificador.consultarRegularidade).mockReturnValue(false);

    await expect(central.publicar(emp)).rejects.toThrow('Leitor irregular');
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });



  // T18: O resumo salvo reflete o prazo vigente (base + renovações) e estado literal 'ATIVO'
  it('T18 (R18): envia resumo com prazo vigente atualizado após renovações', async () => {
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



  // T19 (Ordem assíncrona estrita): garante via Promise pendente que o aviso só dispara após salvarRegistro resolver
  it('T19 (R19): não inicia envio de aviso enquanto salvamento estiver pendente', async () => {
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



  // T19b: Propagação de erros tanto do repositório quanto do notificador
  it('T19b (R19): propaga falha de salvamento e falha de notificação', async () => {
    const { central, emp, repositorio, notificador } = criarCenario();

    vi.mocked(repositorio.salvarRegistro).mockRejectedValueOnce(new Error('Erro no repositório'));
    await expect(central.publicar(emp)).rejects.toThrow('Erro no repositório');
    expect(notificador.enviarAviso).not.toHaveBeenCalled();

    vi.mocked(notificador.enviarAviso).mockRejectedValueOnce(new Error('Erro na mensageria'));
    await expect(central.publicar(emp)).rejects.toThrow('Erro na mensageria');
  });



  // T20: Empréstimo já devolvido é barrado imediatamente antes de qualquer chamada externa
  it('T20 (R20): rejeita empréstimo devolvido antes de acionar qualquer colaborador', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    emp.devolver(0);

    await expect(central.publicar(emp)).rejects.toThrow('Empréstimo devolvido não pode ser publicado');
    expect(verificador.consultarRegularidade).not.toHaveBeenCalled();
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });
});