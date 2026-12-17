import { Pipe, PipeTransform } from '@angular/core';
import { EstadoLibro } from './libro';

// Única fuente de los textos que ve el usuario. El valor que va al servidor sigue siendo el enum
const TEXTOS: Record<EstadoLibro, string> = {
  QUIERO_LEER: 'Quiero leer',
  LEYENDO: 'Leyendo',
  LEIDO: 'Leído',
};

@Pipe({ name: 'estadoLibro' })
export class EstadoLibroPipe implements PipeTransform {
  // Recibe string: si el servidor manda un estado que aquí no se conoce, se muestra tal cual
  transform(estado: string): string {
    return TEXTOS[estado as EstadoLibro] ?? estado;
  }
}
