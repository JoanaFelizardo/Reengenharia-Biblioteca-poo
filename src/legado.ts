export type CategoriaLeitor = 'COMUM' | 'DOCENTE';
export type Modalidade = 'REGULAR' | 'RAPIDO';
export type EstadoEmprestimo = 'ATIVO' | 'DEVOLVIDO';

export class Exemplar {
  public emprestado = false;
  constructor(public readonly patrimonio: string, public titulo: string) {
    if (!patrimonio.trim() || !titulo.trim()) throw new RangeError('Exemplar inválido');
  }
}

export class Filial {
  public exemplares: Exemplar[] = [];
  constructor(public readonly codigo: string, public nome: string) {
    if (!codigo.trim() || !nome.trim()) throw new RangeError('Filial inválida');
  }
  incluir(exemplar: Exemplar): void {
    if (this.exemplares.some(e => e.patrimonio === exemplar.patrimonio)) throw new Error('Patrimônio duplicado');
    this.exemplares.push(exemplar);
  }
  retirar(patrimonio: string): Exemplar {
    const i = this.exemplares.findIndex(e => e.patrimonio === patrimonio);
    if (i < 0) throw new Error('Exemplar ausente');
    return this.exemplares.splice(i, 1)[0]!;
  }
  consultar(patrimonio: string): Exemplar | undefined { return this.exemplares.find(e => e.patrimonio === patrimonio); }
  possui(patrimonio: string): boolean { return this.consultar(patrimonio) !== undefined; }
  quantidade(): number { return this.exemplares.length; }
}

export class Leitor {
  constructor(public readonly matricula: string, public nome: string, public categoria: CategoriaLeitor) {
    if (!matricula.trim() || !nome.trim()) throw new RangeError('Leitor inválido');
  }
}
export class Atendente {
  constructor(public readonly matricula: string, public nome: string) {
    if (!matricula.trim() || !nome.trim()) throw new RangeError('Atendente inválido');
  }
}
export class Renovacao {
  constructor(public numero: number, public diasAdicionais: number) {}
}

export class Emprestimo {
  public estado: EstadoEmprestimo = 'ATIVO';
  public renovacoes: Renovacao[] = [];
  constructor(
    public readonly codigo: string,
    public exemplar: Exemplar,
    public leitor: Leitor,
    public atendente: Atendente,
    public modalidade: Modalidade,
  ) {
    if (!codigo.trim()) throw new RangeError('Empréstimo inválido');
    exemplar.emprestado = true;
  }
  renovar(diasAdicionais: number): void {
    if (this.estado !== 'ATIVO') throw new Error('Empréstimo encerrado');
    if (!Number.isInteger(diasAdicionais) || diasAdicionais < 1 || diasAdicionais > 7)
      throw new RangeError('Dias inválidos');
    if (this.renovacoes.length >= 2) throw new Error('Limite de renovações');
    this.renovacoes.push(new Renovacao(this.renovacoes.length + 1, diasAdicionais));
  }
  devolver(diasAtraso: number): void {
    if (this.estado !== 'ATIVO') throw new Error('Empréstimo encerrado');
    if (!Number.isInteger(diasAtraso) || diasAtraso < 0) throw new RangeError('Atraso inválido');
    this.estado = 'DEVOLVIDO';
    this.exemplar.emprestado = false;
  }
  consultarEstado(): EstadoEmprestimo { return this.estado; }
  listarRenovacoes(): ReadonlyArray<{ numero: number; diasAdicionais: number }> {
    return this.renovacoes.map(r => ({ numero: r.numero, diasAdicionais: r.diasAdicionais }));
  }
}

export class EmprestimoBalcao extends Emprestimo {
  override devolver(diasAtraso: number): void {
    if (diasAtraso > 0) throw new Error('Devolução em atraso proibida');
    super.devolver(diasAtraso);
  }
}
export type ResumoRegistro = {
  codigo: string; patrimonio: string; matricula: string; prazoDias: number; estado: 'ATIVO';
};
export interface OperacoesBiblioteca {
  consultarRegularidade(matricula: string): boolean;
  salvarRegistro(resumo: ResumoRegistro): Promise<void>;
  enviarAviso(matricula: string, mensagem: string): Promise<void>;
}
export class ConsultaCadastro implements OperacoesBiblioteca {
  consultarRegularidade(_matricula: string): boolean { return true; }
  async salvarRegistro(_resumo: ResumoRegistro): Promise<void> { throw new Error('Operação indisponível'); }
  async enviarAviso(_matricula: string, _mensagem: string): Promise<void> { throw new Error('Operação indisponível'); }
}
export class ArquivoEmprestimos implements OperacoesBiblioteca {
  consultarRegularidade(_matricula: string): boolean { throw new Error('Operação indisponível'); }
  async salvarRegistro(_resumo: ResumoRegistro): Promise<void> {}
  async enviarAviso(_matricula: string, _mensagem: string): Promise<void> { throw new Error('Operação indisponível'); }
}
export class MensageriaLeitor implements OperacoesBiblioteca {
  consultarRegularidade(_matricula: string): boolean { throw new Error('Operação indisponível'); }
  async salvarRegistro(_resumo: ResumoRegistro): Promise<void> { throw new Error('Operação indisponível'); }
  async enviarAviso(_matricula: string, _mensagem: string): Promise<void> {}
}
export class CentralCirculacao {
  public emprestimos: Emprestimo[] = [];
  public consulta = new ConsultaCadastro();
  public arquivo = new ArquivoEmprestimos();
  public mensageria = new MensageriaLeitor();

  abrir(filial: Filial, codigo: string, patrimonio: string, leitor: Leitor,
        atendente: Atendente, modalidade: Modalidade): Emprestimo {
    const exemplar = filial.consultar(patrimonio);
    if (!exemplar) throw new Error('Exemplar não pertence à filial');
    const emprestimo = new Emprestimo(codigo, exemplar, leitor, atendente, modalidade);
    this.emprestimos.push(emprestimo);
    return emprestimo;
  }
  calcularPrazo(modalidade: Modalidade, categoria: CategoriaLeitor): number {
    let base: number;
    switch (modalidade) {
      case 'REGULAR': base = 14; break;
      case 'RAPIDO': base = 7; break;
      default: throw new RangeError('Modalidade inválida');
    }
    return base + (categoria === 'DOCENTE' ? 3 : 0);
  }
  async publicar(emprestimo: Emprestimo): Promise<void> {
    if (!this.consulta.consultarRegularidade(emprestimo.leitor.matricula))
      throw new Error('Leitor irregular');
    const prazoDias = this.calcularPrazo(emprestimo.modalidade, emprestimo.leitor.categoria);
    const resumo: ResumoRegistro = {
      codigo: emprestimo.codigo, patrimonio: emprestimo.exemplar.patrimonio,
      matricula: emprestimo.leitor.matricula, prazoDias, estado: 'ATIVO',
    };
    await this.arquivo.salvarRegistro(resumo);
    await this.mensageria.enviarAviso(emprestimo.leitor.matricula,
      `Empréstimo ${emprestimo.codigo}: prazo de ${prazoDias} dias.`);
  }
}
