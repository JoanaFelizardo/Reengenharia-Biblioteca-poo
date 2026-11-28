import { describe, expect, it } from 'vitest';
import { Exemplar, Filial, Leitor, Atendente, CentralCirculacao } from '../src/legado';

function criarCenario() {
  const filial = new Filial('F1','Centro');
  const exemplar = new Exemplar('PAT-1','Algoritmos');
  filial.incluir(exemplar);
  const leitor = new Leitor('L1','Ana','COMUM');
  const atendente = new Atendente('A1','Lia');
  
  return { filial, exemplar, leitor, atendente, central: new CentralCirculacao() };
}

describe('Caracterização: comportamentos válidos do legado', () => {

  it('inclui e consulta um exemplar no acervo', () => {
    const c = criarCenario();

    expect(c.filial.quantidade()).toBe(1);
    expect(c.filial.consultar('PAT-1')).toBe(c.exemplar);

  });

  it('abre um empréstimo válido e sinaliza a indisponibilidade',()=>{

    const c=criarCenario();
    const e=c.central.abrir(c.filial,'EMP-1','PAT-1',c.leitor,c.atendente,'REGULAR');

    expect(e.consultarEstado()).toBe('ATIVO');
    expect(c.exemplar.emprestado).toBe(true);

  });

  it('permite renovações válidas e libera exemplar após devolução',()=>{
    const c=criarCenario();
    const e=c.central.abrir(c.filial,'EMP-1','PAT-1',c.leitor,c.atendente,'REGULAR');

    e.renovar(3);e.renovar(2);e.devolver(0);

    expect(e.listarRenovacoes()).toEqual([{numero:1,diasAdicionais:3},{numero:2,diasAdicionais:2}]);
    expect(e.consultarEstado()).toBe('DEVOLVIDO');
    expect(c.exemplar.emprestado).toBe(false);

  });

  it('calcula os prazos-base observáveis',()=>{
    const c=new CentralCirculacao();

    expect(c.calcularPrazo('REGULAR','COMUM')).toBe(14);
    expect(c.calcularPrazo('RAPIDO','DOCENTE')).toBe(10);

  });
  
});
