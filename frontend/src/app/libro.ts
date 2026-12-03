export type EstadoLibro = 'QUIERO_LEER' | 'LEYENDO' | 'LEIDO';

export interface Libro {
  id: number;
  titulo: string;
  autor: string | null;
  estado: EstadoLibro;
  fechaFin: string | null;
  nota: number | null;
  comentario: string | null;
}
