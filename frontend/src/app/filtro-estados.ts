import { Component, model } from '@angular/core';
import { EstadoLibro } from './libro';

interface OpcionFiltro {
  valor: EstadoLibro | null;
  texto: string;
}

@Component({
  selector: 'app-filtro-estados',
  template: `
    <div role="group" aria-label="Filtrar por estado">
      @for (opcion of opciones; track opcion.texto) {
        <button
          type="button"
          [class.activo]="estado() === opcion.valor"
          [attr.aria-pressed]="estado() === opcion.valor"
          (click)="estado.set(opcion.valor)"
        >
          {{ opcion.texto }}
        </button>
      }
    </div>
  `,
  styles: `
    div {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    button {
      min-height: 44px;
      padding: 0 1rem;
      font: inherit;
      color: #1f1f1f;
      background: #ffffff;
      border: 2px solid #6b6b6b;
      border-radius: 22px;
    }
    /* El botón pulsado cambia de fondo y de borde, no solo de color del texto */
    .activo {
      color: #ffffff;
      background: #1f1f1f;
      border-color: #1f1f1f;
    }
  `,
})
export class FiltroEstados {
  // null = «Todos»: es el filtro activo al abrir la pantalla
  readonly estado = model<EstadoLibro | null>(null);

  protected readonly opciones: OpcionFiltro[] = [
    { valor: null, texto: 'Todos' },
    { valor: 'QUIERO_LEER', texto: 'Quiero leer' },
    { valor: 'LEYENDO', texto: 'Leyendo' },
    { valor: 'LEIDO', texto: 'Leído' },
  ];
}
