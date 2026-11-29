import { describe, expect, it, vi } from 'vitest';
import { Atendente, CentralCirculacao, Emprestimo, Exemplar, Filial, Leitor, NotificadorLeitor, PoliticaPrazo, PoliticaRapido, PoliticaRegular, PublicadorEmprestimo, Renovacao, RepositorioEmprestimo, VerificadorRegularidade } from '../src/legado';


describe('Domínio e Invariantes (R01-R13)', () => {

 it('R01/R02: rejeita identificadores/nomes vazios e categorias inválidas', () => {
    expect(() => new Filial('', 'Central')).toThrow(RangeError);
    expect(() => new Filial('F1', '   ')).toThrow(RangeError);
    expect(() => new Exemplar('', 'Livro')).toThrow(RangeError);
    expect(() => new Exemplar('P1', '')).toThrow(RangeError);
    expect(() => new Atendente('', 'Ana')).toThrow(RangeError);
    expect(() => new Leitor('M1', 'Bia', 'VIP' as any)).toThrow(RangeError);
  });



  it('R03/R04: controla inclusão, identidade de instância e bloqueia duplicidade entre filiais', () => {
    const f1 = new Filial('F1', 'Central');
    const f2 = new Filial('F2', 'Norte');
    const x1 = new Exemplar('P1', 'Clean Code');
    const cloneMesmoPatrimonio = new Exemplar('P1', 'Clean Code');

    f1.incluir(x1);
    expect(f1.possui('P1')).toBe(true);
    expect(f1.contem(x1)).toBe(true);
    expect(f1.contem(cloneMesmoPatrimonio)).toBe(false);
    expect(f1.quantidade()).toBe(1);

    // Patrimônio duplicado na mesma filial
    expect(() => f1.incluir(cloneMesmoPatrimonio)).toThrow();
    // Mesma instância em outra filial simultaneamente
    expect(() => f2.incluir(x1)).toThrow();

    // Retirada libera para outra filial
    const retirado = f1.retirar('P1');
    expect(retirado).toBe(x1);
    expect(f1.quantidade()).toBe(0);
    f2.incluir(x1);
    expect(f2.contem(x1)).toBe(true);
  });



  it('R05–R08: exige exemplar pertencente à filial e impede empréstimo simultâneo ou retirada emprestado', () => {
    const f1 = new Filial('F1', 'Central');
    const f2 = new Filial('F2', 'Norte');
    const x1 = new Exemplar('P1', 'DDD');
    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    const regular = new PoliticaRegular();

    f1.incluir(x1);

    // Filial errada
    expect(() => new Emprestimo('E1', f2, x1, leitor, atendente, regular)).toThrow();

    const emp1 = new Emprestimo('E1', f1, x1, leitor, atendente, regular);
    expect(x1.disponivel()).toBe(false);

    // Segundo empréstimo simultâneo e retirada enquanto emprestado falham
    expect(() => new Emprestimo('E2', f1, x1, leitor, atendente, regular)).toThrow();
    expect(() => f1.retirar('P1')).toThrow();
  });



  it('R09–R13: renovações respeitam limite de 2, teto de 10 dias e devolução libera exemplar', () => {
    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Refactoring');
    const leitor = new Leitor('L1', 'Carlos', 'COMUM');
    const atendente = new Atendente('A1', 'Dora');
    f1.incluir(x1);

    const emp = new Emprestimo('E1', f1, x1, leitor, atendente, new PoliticaRegular());
    expect(emp.prazoVigente()).toBe(14);

    // Validação direta de Renovacao
    expect(() => new Renovacao(0, 5)).toThrow(RangeError);
    expect(() => new Renovacao(3, 5)).toThrow(RangeError);
    expect(() => new Renovacao(1, 0)).toThrow(RangeError);
    expect(() => new Renovacao(1, 8)).toThrow(RangeError);

    // 1ª renovação: +6 dias (total 20)
    emp.renovar(6);
    expect(emp.prazoVigente()).toBe(20);

    // 2ª renovação excedendo teto de 10 dias acumulados (6 + 5 = 11 > 10)
    expect(() => emp.renovar(5)).toThrow();

    // 2ª renovação dentro do teto: +4 dias (total 24)
    emp.renovar(4);
    expect(emp.prazoVigente()).toBe(24);

    // 3ª renovação bloqueada
    expect(() => emp.renovar(1)).toThrow();

    // Lista imutável
    const lista = emp.listarRenovacoes();
    expect(lista).toHaveLength(2);
    expect(() => (lista as any).push({ numero: 3, diasAdicionais: 1 })).toThrow();

    // Devolução com atraso positivo é válida (R12) e libera o exemplar (R07)
    emp.devolver(3);
    expect(emp.consultarEstado()).toBe('DEVOLVIDO');
    expect(x1.disponivel()).toBe(true);

    // Operações após encerrado falham (R13)
    expect(() => emp.renovar(2)).toThrow();
    expect(() => emp.devolver(0)).toThrow();
  });
  
});


describe ('Polimorfismo de Prazo (R14-R16)', () => {

  it('calcula prazos-base corretos para Regular e Rápido e aceita política customizada', () => {
    const regular = new PoliticaRegular();
    const rapido = new PoliticaRapido();

    expect(regular.calcularPrazoBase('COMUM')).toBe(14);
    expect(regular.calcularPrazoBase('DOCENTE')).toBe(17);
    expect(rapido.calcularPrazoBase('COMUM')).toBe(7);
    expect(rapido.calcularPrazoBase('DOCENTE')).toBe(10);
    expect(() => regular.calcularPrazoBase('OUTRO' as any)).toThrow(RangeError);

    // Extensibilidade OCP: política customizada sem alterar Emprestimo ou Central
    const politicaEspecial: PoliticaPrazo = {
      calcularPrazoBase: () => 30,
    };

    const f1 = new Filial('F1', 'Central');
    const x1 = new Exemplar('P1', 'Design Patterns');
    f1.incluir(x1);
    const central = new CentralCirculacao();

    const emp = central.abrir(
      f1,
      'E10',
      'P1',
      new Leitor('L1', 'Ana', 'COMUM'),
      new Atendente('A1', 'Beto'),
      politicaEspecial
    );
    expect(emp.prazoVigente()).toBe(30);
  });

});


describe ('Publicação Assíncrona e DIP (R17-R20)', () => {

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


  it('R18/R19: salva registro com prazo vigente atualizado e só depois envia aviso', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    emp.renovar(5); // 10 (Docente Rápido) + 5 = 15 dias

    const ordem: string[] = [];
    vi.mocked(repositorio.salvarRegistro).mockImplementation(async () => {
      ordem.push('salvar');
    });
    vi.mocked(notificador.enviarAviso).mockImplementation(async () => {
      ordem.push('avisar');
    });

    await central.publicar(emp);

    expect(verificador.consultarRegularidade).toHaveBeenCalledWith('M99');
    expect(repositorio.salvarRegistro).toHaveBeenCalledWith({
      codigo: 'E100',
      patrimonio: 'P1',
      matricula: 'M99',
      prazoDias: 15,
      estado: 'ATIVO',
    });
    expect(notificador.enviarAviso).toHaveBeenCalledWith(
      'M99',
      'Empréstimo E100: prazo de 15 dias.'
    );
    expect(ordem).toEqual(['salvar', 'avisar']);

  });



  it('R17: bloqueia leitor irregular sem salvar nem notificar', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    vi.mocked(verificador.consultarRegularidade).mockReturnValue(false);

    await expect(central.publicar(emp)).rejects.toThrow('Leitor irregular');
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });



  it('R20: rejeita empréstimo devolvido antes de acionar qualquer colaborador', async () => {
    const { central, emp, verificador, repositorio, notificador } = criarCenario();
    emp.devolver(0);

    await expect(central.publicar(emp)).rejects.toThrow('Empréstimo devolvido não pode ser publicado');
    expect(verificador.consultarRegularidade).not.toHaveBeenCalled();
    expect(repositorio.salvarRegistro).not.toHaveBeenCalled();
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
  });



  it('propaga falha de persistência sem enviar aviso posterior', async () => {
    const { central, emp, repositorio, notificador } = criarCenario();
    vi.mocked(repositorio.salvarRegistro).mockRejectedValueOnce(new Error('Falha no banco'));

    await expect(central.publicar(emp)).rejects.toThrow('Falha no banco');
    expect(notificador.enviarAviso).not.toHaveBeenCalled();
    
  });

});
