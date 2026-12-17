import { Component, model } from '@angular/core';
import { EstadoLibroPipe } from './estado-libro.pipe';
import { ESTADOS_LIBRO, EstadoLibro } from './libro';

@Component({
  selector: 'app-filtro-estados',
  imports: [EstadoLibroPipe],
  template: `
    <div role="group" aria-label="Filtrar por estado">
      <!-- «Todos» no es un estado del libro: va fijo, fuera del pipe -->
      <button
        type="button"
        [class.activo]="estado() === null"
        [attr.aria-pressed]="estado() === null"
        (click)="estado.set(null)"
      >
        Todos
      </button>
      @for (valor of estados; track valor) {
        <button
          type="button"
          [class.activo]="estado() === valor"
          [attr.aria-pressed]="estado() === valor"
          (click)="estado.set(valor)"
        >
          {{ valor | estadoLibro }}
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

  protected readonly estados = ESTADOS_LIBRO;
}
