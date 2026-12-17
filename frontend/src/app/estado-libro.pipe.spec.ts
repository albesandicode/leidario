import { EstadoLibroPipe } from './estado-libro.pipe';

describe('EstadoLibroPipe', () => {
  const pipe = new EstadoLibroPipe();

  it('QUIERO_LEER se muestra como «Quiero leer»', () => {
    expect(pipe.transform('QUIERO_LEER')).toBe('Quiero leer');
  });

  it('LEYENDO se muestra como «Leyendo»', () => {
    expect(pipe.transform('LEYENDO')).toBe('Leyendo');
  });

  it('LEIDO se muestra como «Leído»', () => {
    expect(pipe.transform('LEIDO')).toBe('Leído');
  });

  it('un estado desconocido se devuelve tal cual', () => {
    expect(pipe.transform('ABANDONADO')).toBe('ABANDONADO');
  });
});
