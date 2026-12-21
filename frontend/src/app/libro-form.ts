import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { EstadoLibroPipe } from './estado-libro.pipe';
import { ESTADOS_LIBRO, EstadoLibro, Libro, NuevoLibro } from './libro';
import { LibroService } from './libro.service';

// Un título con solo espacios cuenta como vacío (igual que @NotBlank en el servidor)
function sinSoloEspacios(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value.trim() === '' ? { required: true } : null;
}

// Un libro leído tiene que llevar nota (igual que isLeidoConNota en el servidor).
// Va en el grupo porque mira dos campos: el estado y la nota
function leidoConNota(grupo: AbstractControl): ValidationErrors | null {
  const estado = grupo.get('estado')?.value;
  const nota = grupo.get('nota')?.value;
  return estado === 'LEIDO' && (nota === null || nota === '') ? { leidoSinNota: true } : null;
}

// Texto vacío → null, para que el servidor guarde "sin dato" y no ""
function textoONull(valor: string): string | null {
  return valor.trim() === '' ? null : valor;
}

@Component({
  selector: 'app-libro-form',
  imports: [ReactiveFormsModule, EstadoLibroPipe],
  template: `
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <h2>{{ libro() ? 'Editar libro' : 'Añadir libro' }}</h2>

      <label for="titulo">Título</label>
      <input
        #campoTitulo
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

      <label for="isbn">ISBN (opcional)</label>
      <input
        id="isbn"
        type="text"
        inputmode="text"
        autocomplete="off"
        formControlName="isbn"
        [attr.aria-invalid]="mostrarError('isbn')"
        [attr.aria-describedby]="mostrarError('isbn') ? 'error-isbn' : null"
      />
      @if (mostrarError('isbn')) {
        <p id="error-isbn" class="error" role="alert">
          El ISBN tiene que tener 10 o 13 cifras; el de 10 puede acabar en X
        </p>
      }

      <label for="estado">Estado</label>
      <select
        id="estado"
        formControlName="estado"
        [attr.aria-invalid]="mostrarError('estado')"
        [attr.aria-describedby]="mostrarError('estado') ? 'error-estado' : null"
      >
        <option value="">Elige un estado</option>
        @for (estado of estados; track estado) {
          <option [value]="estado">{{ estado | estadoLibro }}</option>
        }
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
        [attr.aria-invalid]="mostrarError('nota') || faltaNota()"
        [attr.aria-describedby]="
          mostrarError('nota') ? 'error-nota' : faltaNota() ? 'error-nota-leido' : null
        "
      />
      @if (mostrarError('nota')) {
        <p id="error-nota" class="error" role="alert">
          La nota tiene que ser un número entero del 1 al 5
        </p>
      } @else if (faltaNota()) {
        <p id="error-nota-leido" class="error" role="alert">Un libro leído tiene que llevar nota</p>
      }

      <label for="comentario">Comentario</label>
      <textarea id="comentario" rows="3" formControlName="comentario"></textarea>

      @if (errorServidor(); as mensaje) {
        <p class="error" role="alert">{{ mensaje }}</p>
      }

      <button type="submit" [disabled]="enviando()">
        {{ enviando() ? 'Guardando…' : 'Guardar' }}
      </button>
      @if (libro()) {
        <button type="button" class="secundario" (click)="cancelado.emit()">Cancelar</button>
      }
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
    .secundario {
      margin-top: 0.5rem;
      color: #1f1f1f;
      background: #ffffff;
      border: 2px solid #6b6b6b;
    }
    .error {
      margin: 0;
      color: #a4161a;
    }
  `,
})
export class LibroForm {
  private readonly libroService = inject(LibroService);

  // Libro que se está editando; null = añadir uno nuevo
  readonly libro = input<Libro | null>(null);

  // Avisa a la pantalla de que hay un libro nuevo o editado, para que vuelva a pedir la lista
  readonly guardado = output<void>();

  // Avisa de que se deja de editar sin guardar
  readonly cancelado = output<void>();

  private readonly campoTitulo = viewChild.required<ElementRef<HTMLInputElement>>('campoTitulo');

  // Opciones del desplegable: el value es el enum, el texto lo pone el pipe
  protected readonly estados = ESTADOS_LIBRO;

  protected readonly enviando = signal(false);
  protected readonly errorServidor = signal<string | null>(null);

  protected readonly form = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, sinSoloEspacios],
    }),
    autor: new FormControl('', { nonNullable: true }),
    // Opcional: vacío vale (pattern no mira el vacío); si no, 10 o 13 cifras (el de 10 puede acabar en X)
    isbn: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(/^(\d{9}[\dX]|\d{13})$/),
    }),
    estado: new FormControl('', { nonNullable: true, validators: Validators.required }),
    fechaFin: new FormControl('', { nonNullable: true }),
    nota: new FormControl<number | null>(null, [
      Validators.min(1),
      Validators.max(5),
      Validators.pattern(/^\d+$/),
    ]),
    comentario: new FormControl('', { nonNullable: true }),
  }, { validators: leidoConNota });

  constructor() {
    // Cada vez que cambia el libro a editar, el formulario se rellena con sus datos (o se vacía)
    effect(() => {
      const libro = this.libro();
      untracked(() => {
        this.errorServidor.set(null);
        if (!libro) {
          this.form.reset();
          return;
        }
        this.form.reset({
          titulo: libro.titulo,
          autor: libro.autor ?? '',
          estado: libro.estado,
          fechaFin: libro.fechaFin ?? '',
          nota: libro.nota,
          comentario: libro.comentario ?? '',
          isbn: libro.isbn ?? '',
        });
        // El foco va al título: en el móvil, además, el navegador sube hasta el formulario
        this.campoTitulo().nativeElement.focus();
      });
    });
  }

  // El error de un campo solo se enseña después de tocarlo o de pulsar Guardar
  protected mostrarError(campo: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[campo];
    return control.invalid && control.touched;
  }

  // «Leído» sin nota: el aviso sale bajo la nota, cuando se ha tocado o al pulsar Guardar
  protected faltaNota(): boolean {
    return this.form.hasError('leidoSinNota') && this.form.controls.nota.touched;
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
      isbn: textoONull(valor.isbn),
    };

    // Con un libro para editar → PUT con su id; si no → POST de uno nuevo
    const editando = this.libro();
    const peticion = editando
      ? this.libroService.editar(editando.id, libro)
      : this.libroService.guardar(libro);

    this.enviando.set(true);
    peticion.subscribe({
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
