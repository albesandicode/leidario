import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { EstadoLibro, NuevoLibro } from './libro';
import { LibroService } from './libro.service';

// Un título con solo espacios cuenta como vacío (igual que @NotBlank en el servidor)
function sinSoloEspacios(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value.trim() === '' ? { required: true } : null;
}

// Texto vacío → null, para que el servidor guarde "sin dato" y no ""
function textoONull(valor: string): string | null {
  return valor.trim() === '' ? null : valor;
}

@Component({
  selector: 'app-libro-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <h2>Añadir libro</h2>

      <label for="titulo">Título</label>
      <input
        id="titulo"
        type="text"
        formControlName="titulo"
        [attr.aria-invalid]="mostrarError('titulo')"
        [attr.aria-describedby]="mostrarError('titulo') ? 'error-titulo' : null"
      />
      @if (mostrarError('titulo')) {
        <p id="error-titulo" class="error" role="alert">Un libro no puede ir sin título</p>
      }

      <label for="autor">Autor</label>
      <input id="autor" type="text" formControlName="autor" />

      <label for="estado">Estado</label>
      <select
        id="estado"
        formControlName="estado"
        [attr.aria-invalid]="mostrarError('estado')"
        [attr.aria-describedby]="mostrarError('estado') ? 'error-estado' : null"
      >
        <option value="">Elige un estado</option>
        <option value="QUIERO_LEER">Quiero leer</option>
        <option value="LEYENDO">Leyendo</option>
        <option value="LEIDO">Leído</option>
      </select>
      @if (mostrarError('estado')) {
        <p id="error-estado" class="error" role="alert">Un libro no puede ir sin estado</p>
      }

      <label for="fechaFin">Fecha de fin</label>
      <input id="fechaFin" type="date" formControlName="fechaFin" />

      <label for="nota">Nota (1 a 5)</label>
      <input
        id="nota"
        type="number"
        min="1"
        max="5"
        step="1"
        inputmode="numeric"
        formControlName="nota"
        [attr.aria-invalid]="mostrarError('nota')"
        [attr.aria-describedby]="mostrarError('nota') ? 'error-nota' : null"
      />
      @if (mostrarError('nota')) {
        <p id="error-nota" class="error" role="alert">
          La nota tiene que ser un número entero del 1 al 5
        </p>
      }

      <label for="comentario">Comentario</label>
      <textarea id="comentario" rows="3" formControlName="comentario"></textarea>

      @if (errorServidor(); as mensaje) {
        <p class="error" role="alert">{{ mensaje }}</p>
      }

      <button type="submit" [disabled]="enviando()">
        {{ enviando() ? 'Guardando…' : 'Guardar' }}
      </button>
    </form>
  `,
  styles: `
    form {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      margin-bottom: 1.5rem;
    }
    label {
      margin-top: 0.5rem;
    }
    input,
    select,
    textarea,
    button {
      width: 100%;
      box-sizing: border-box;
      min-height: 44px;
      font: inherit;
    }
    /* iOS (Safari y Chrome) da al campo de fecha un ancho mínimo propio y se sale de la pantalla */
    input[type='date'] {
      min-width: 0;
      -webkit-appearance: none;
      appearance: none;
    }
    /* Sin la apariencia nativa, iOS centra la fecha: se alinea a la izquierda como el resto */
    input[type='date']::-webkit-date-and-time-value {
      text-align: left;
    }
    button {
      margin-top: 1rem;
    }
    .error {
      margin: 0;
      color: #a4161a;
    }
  `,
})
export class LibroForm {
  private readonly libroService = inject(LibroService);

  // Avisa a la pantalla de que hay un libro nuevo, para que vuelva a pedir la lista
  readonly guardado = output<void>();

  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, sinSoloEspacios],
    }),
    autor: new FormControl('', { nonNullable: true }),
    estado: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fechaFin: new FormControl('', { nonNullable: true }),
    nota: new FormControl<number | null>(null, [
      Validators.min(1),
      Validators.max(5),
      Validators.pattern(/^\d+$/),
    ]),
    comentario: new FormControl('', { nonNullable: true }),
  });

  // El error de un campo solo se enseña después de tocarlo o de pulsar Guardar
  protected mostrarError(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.invalid && control.touched;
  }

  protected guardar(): void {
    this.errorServidor.set(null);
    if (this.form.invalid) {
      // Sin reset(): lo que había escrito se queda en el formulario
      this.form.markAllAsTouched();
      return;
    }

    const valor = this.form.getRawValue();
    const libro: NuevoLibro = {
      titulo: valor.titulo.trim(),
      autor: textoONull(valor.autor),
      estado: valor.estado as EstadoLibro,
      fechaFin: textoONull(valor.fechaFin),
      nota: valor.nota,
      comentario: textoONull(valor.comentario),
    };

    this.enviando.set(true);
    this.libroService.guardar(libro).subscribe({
      next: () => {
        this.enviando.set(false);
        this.form.reset();
        this.guardado.emit();
      },
      error: (error: HttpErrorResponse) => {
        this.enviando.set(false);
        this.errorServidor.set(
          error.status === 400 && error.error?.mensaje
            ? error.error.mensaje
            : 'No se ha podido guardar. Comprueba la conexión con el servidor.',
        );
      },
    });
  }
}
