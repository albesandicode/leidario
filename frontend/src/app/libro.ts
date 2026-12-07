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

// Lo que se envía en el POST: igual que Libro, pero sin id (lo pone el servidor)
export interface NuevoLibro {
  titulo: string;
  autor: string | null;
  estado: EstadoLibro;
  fechaFin: string | null;
  nota: number | null;
  comentario: string | null;
}
