export type CategoriaLeitor = 'COMUM' | 'DOCENTE';
export type EstadoEmprestimo = 'ATIVO' | 'DEVOLVIDO';

export class Exemplar {
  #filial: Filial | null = null;
  #emprestimoAtivo: Emprestimo | null = null;

  constructor(public readonly patrimonio: string, public readonly titulo: string) {
    if (!patrimonio.trim() || !titulo.trim()) throw new RangeError('Exemplar inválido');
  }

  disponivel(): boolean {
    return this.#emprestimoAtivo === null || this.#emprestimoAtivo.consultarEstado() === 'DEVOLVIDO';
  }

  associarA(filial: Filial | null): void {
    if (filial === null) {
      if (!this.disponivel()) {
        throw new Error('Exemplar emprestado não pode ser desvinculado');
      }
      this.#filial = null;
      return;
    }
    if (!(filial instanceof Filial)) {
      throw new TypeError('Filial inválida');
    }
    if (this.#filial !== null && this.#filial !== filial) {
      throw new Error('Exemplar já pertence a outra filial');
    }
    if (!filial.contem(this)) {
      throw new Error('Filial não contém este exemplar');
    }
    this.#filial = filial;
  }

  vincular(emprestimo: Emprestimo | null): void {
    if (emprestimo === null) {
      if (this.#emprestimoAtivo !== null && this.#emprestimoAtivo.consultarEstado() === 'ATIVO') {
        throw new Error('Empréstimo ainda está ativo');
      }
      this.#emprestimoAtivo = null;
      return;
    }
    if (!(emprestimo instanceof Emprestimo)) {
      throw new TypeError('Empréstimo inválido');
    }
    if (emprestimo.exemplarEmprestado !== this || emprestimo.consultarEstado() !== 'ATIVO') {
      throw new Error('Vínculo de empréstimo inconsistente');
    }
    if (!this.disponivel() && this.#emprestimoAtivo !== emprestimo) {
      throw new Error('Exemplar já está emprestado');
    }
    this.#emprestimoAtivo = emprestimo;
  }
}

export class Filial {
  #exemplares: Exemplar[] = [];

  constructor(public readonly codigo: string, public readonly nome: string) {
    if (!codigo.trim() || !nome.trim()) throw new RangeError('Filial inválida');
  }

  incluir(exemplar: Exemplar): void {
    if (!(exemplar instanceof Exemplar)) throw new TypeError('Exemplar inválido');
    if (this.#exemplares.some(e => e.patrimonio === exemplar.patrimonio)) {
      throw new Error('Patrimônio duplicado');
    }
    this.#exemplares.push(exemplar);
    try {
      exemplar.associarA(this);
    } catch (erro) {
      this.#exemplares.pop();
      throw erro;
    }
  }

  retirar(patrimonio: string): Exemplar {
    const i = this.#exemplares.findIndex(e => e.patrimonio === patrimonio);
    if (i < 0) throw new Error('Exemplar ausente');
    const exemplar = this.#exemplares[i]!;
    if (!exemplar.disponivel()) {
      throw new Error('Exemplar emprestado não pode ser retirado');
    }
    exemplar.associarA(null);
    this.#exemplares.splice(i, 1);
    return exemplar;
  }

  consultar(patrimonio: string): Exemplar | undefined {
    return this.#exemplares.find(e => e.patrimonio === patrimonio);
  }

  // busca pelo código
  possui(patrimonio: string): boolean {
    return this.consultar(patrimonio) !== undefined;
  }
  
  // compara a instância exata na memória
  contem(exemplar: Exemplar): boolean {
    return this.#exemplares.includes(exemplar);
  }

  quantidade(): number {
    return this.#exemplares.length;
  }
}



export class Leitor {
  
  constructor(public readonly matricula: string, public readonly nome: string, public readonly categoria: CategoriaLeitor) {
    if (!matricula.trim() || !nome.trim()) throw new RangeError('Leitor inválido');
    validarCategoria(categoria);
  }
}


export class Atendente {
  constructor(public readonly matricula: string, public readonly nome: string) {
    if (!matricula.trim() || !nome.trim()) throw new RangeError('Atendente inválido');
  }
}


export interface PoliticaPrazo {
  calcularPrazoBase(categoria: CategoriaLeitor): number;
}


function validarCategoria (categoria: CategoriaLeitor): void {
  if (categoria !== 'COMUM' && categoria !== 'DOCENTE'){
    throw new RangeError ('Categoria inválida');
  }
}


export class PoliticaRegular implements PoliticaPrazo {
  calcularPrazoBase(categoria: CategoriaLeitor): number {
    validarCategoria(categoria);
    return categoria === 'DOCENTE' ? 17: 14;
  }
}


export class PoliticaRapido implements PoliticaPrazo{
  calcularPrazoBase(categoria: CategoriaLeitor): number {
    validarCategoria(categoria);
    return categoria === 'DOCENTE' ? 10 : 7;
  }
}


export class Renovacao {
  
  constructor (public readonly numero: number, public readonly diasAdicionais: number){

    if (!Number.isInteger (numero) || numero < 1 || numero > 2){
      throw new RangeError ('Número de renovação inválido');
    }

    if (!Number.isInteger (diasAdicionais) || diasAdicionais < 1 || diasAdicionais > 7) {
      throw new RangeError('Dias adicionais inválidos');
    }
  }
}


export class Emprestimo {
  #estado: EstadoEmprestimo = 'ATIVO';
  #renovacoes: Renovacao[] = [];
  readonly #filial: Filial;
  readonly #exemplar: Exemplar;
  readonly #leitor: Leitor;
  readonly #atendente: Atendente;
  readonly #politica: PoliticaPrazo;

  constructor(
    public readonly codigo: string,
    filial: Filial,
    exemplar: Exemplar,
    leitor: Leitor,
    atendente: Atendente,
    politica: PoliticaPrazo
  ) {
    if (!codigo.trim()) throw new RangeError('Empréstimo inválido');
    if (!(filial instanceof Filial)) throw new TypeError('Filial inválida');
    if (!(exemplar instanceof Exemplar)) throw new TypeError('Exemplar inválido');
    if (!(leitor instanceof Leitor)) throw new TypeError('Leitor inválido');
    if (!(atendente instanceof Atendente)) throw new TypeError('Atendente inválido');
    if (!politica || typeof politica.calcularPrazoBase !== 'function') {
      throw new TypeError('Política inválida');
    }

    const base = politica.calcularPrazoBase(leitor.categoria);
    if (!Number.isInteger(base) || base <= 0) {
      throw new RangeError('Prazo-base inválido');
    }

    if (!filial.contem(exemplar)) {
      throw new Error('Exemplar não pertence à filial');
    }

    this.#filial = filial;
    this.#exemplar = exemplar;
    this.#leitor = leitor;
    this.#atendente = atendente;
    this.#politica = politica;

    exemplar.vincular(this);
  }

  get exemplarEmprestado(): Exemplar {
    return this.#exemplar;
  }

  prazoVigente(): number {
    const base = this.#politica.calcularPrazoBase(this.#leitor.categoria);
    const extra = this.#renovacoes.reduce((soma, r) => soma + r.diasAdicionais, 0);
    return base + extra;
  }

  renovar(diasAdicionais: number): void {
    if (this.#estado !== 'ATIVO') throw new Error('Empréstimo encerrado');
    if (!Number.isInteger(diasAdicionais) || diasAdicionais < 1 || diasAdicionais > 7) {
      throw new RangeError('Dias inválidos');
    }
    if (this.#renovacoes.length >= 2) throw new Error('Limite de renovações');
    const acumulado = this.#renovacoes.reduce((soma, r) => soma + r.diasAdicionais, 0);
    if (acumulado + diasAdicionais > 10) {
      throw new Error('Teto de 10 dias excedido');
    }

    this.#renovacoes.push(new Renovacao(this.#renovacoes.length + 1, diasAdicionais));
  }

  devolver(diasAtraso: number): void {
    if (this.#estado !== 'ATIVO') throw new Error('Empréstimo encerrado');
    if (!Number.isInteger(diasAtraso) || diasAtraso < 0) throw new RangeError('Atraso inválido');
    this.#estado = 'DEVOLVIDO';
  }

  consultarEstado(): EstadoEmprestimo {
    return this.#estado;
  }

  listarRenovacoes(): ReadonlyArray<{ readonly numero: number; readonly diasAdicionais: number }> {
    return Object.freeze(
      this.#renovacoes.map(r => Object.freeze({ numero: r.numero, diasAdicionais: r.diasAdicionais }))
    );
  }

  resumo(): ResumoRegistro {
    if (this.#estado !== 'ATIVO') {
      throw new Error('Resumo indisponível para empréstimo devolvido');
    }
    return {
      codigo: this.codigo,
      patrimonio: this.#exemplar.patrimonio,
      matricula: this.#leitor.matricula,
      prazoDias: this.prazoVigente(),
      estado: 'ATIVO',
    };
  }
}



export type ResumoRegistro = {
  codigo: string;
  patrimonio: string;
  matricula: string;
  prazoDias: number;
  estado: 'ATIVO';
};



export interface VerificadorRegularidade {
  consultarRegularidade(matricula: string): boolean;
}



export interface RepositorioEmprestimo {
  salvarRegistro(resumo: ResumoRegistro): Promise<void>;
}



export interface NotificadorLeitor {
  enviarAviso(matricula: string, mensagem: string): Promise<void>;
}



export class PublicadorEmprestimo {
  readonly #verificador: VerificadorRegularidade;
  readonly #repositorio: RepositorioEmprestimo;
  readonly #notificador: NotificadorLeitor;

  constructor(
    verificador: VerificadorRegularidade,
    repositorio: RepositorioEmprestimo,
    notificador: NotificadorLeitor
  ) {
    this.#verificador = verificador;
    this.#repositorio = repositorio;
    this.#notificador = notificador;
  }

  async publicar(emprestimo: Emprestimo): Promise<void> {
    if (emprestimo.consultarEstado() !== 'ATIVO') {
      throw new Error('Empréstimo devolvido não pode ser publicado');
    }

    const dados = emprestimo.resumo();

    if (!this.#verificador.consultarRegularidade(dados.matricula)) {
      throw new Error('Leitor irregular');
    }

    await this.#repositorio.salvarRegistro(dados);
    await this.#notificador.enviarAviso(
      dados.matricula,
      `Empréstimo ${dados.codigo}: prazo de ${dados.prazoDias} dias.`
    );
  }
}



export class CentralCirculacao {
  readonly #emprestimos: Emprestimo[] = [];
  readonly #publicador?: PublicadorEmprestimo;

  constructor(publicador?: PublicadorEmprestimo) {
    this.#publicador = publicador;
  }

  abrir( filial: Filial, codigo: string, patrimonio: string, leitor: Leitor, atendente: Atendente, politica: PoliticaPrazo): Emprestimo {
    if (!(filial instanceof Filial)) throw new TypeError('Filial inválida');
    const exemplar = filial.consultar(patrimonio);
    if (!exemplar) throw new Error('Exemplar não pertence à filial');

    const emprestimo = new Emprestimo(codigo, filial, exemplar, leitor, atendente, politica);
    this.#emprestimos.push(emprestimo);
    return emprestimo;
  }

  async publicar(emprestimo: Emprestimo): Promise<void> {
    if (!this.#publicador) throw new Error('Publicador não configurado');
    return this.#publicador.publicar(emprestimo);
  }
}
