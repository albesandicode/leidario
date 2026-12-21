import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { EstadoLibroPipe } from './estado-libro.pipe';
import { FiltroEstados } from './filtro-estados';
import { EstadoLibro, Libro } from './libro';
import { LibroForm } from './libro-form';
import { LibroService } from './libro.service';

@Component({
  imports: [RouterOutlet, LibroForm, FiltroEstados, EstadoLibroPipe, DatePipe],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly libroService = inject(LibroService);
  protected readonly libros = signal<Libro[]>([]);

  // false hasta que responde el primer GET: así «Aún no hay libros» no sale mientras se carga
  protected readonly cargado = signal(false);

  // null = «Todos»
  protected readonly filtro = signal<EstadoLibro | null>(null);

  // Libro abierto en el formulario para editarlo; null = el formulario sirve para añadir
  protected readonly libroEditando = signal<Libro | null>(null);

  // Id del libro cuya tarjeta pregunta «¿Eliminar…?»; null = ninguna
  protected readonly libroABorrar = signal<number | null>(null);
  protected readonly borrando = signal(false);
  protected readonly errorBorrar = signal<string | null>(null);

  // Aviso que se lee en voz alta (role="status") después de borrar
  protected readonly aviso = signal<string | null>(null);

  // ISBN cuya portada no ha cargado (Open Library responde 404): en su lugar sale el texto
  protected readonly sinPortada = signal<ReadonlySet<string>>(new Set());

  // Id de la × que tiene que recibir el foco al cancelar
  private readonly focoEnBorrar = signal<number | null>(null);

  private readonly botonNoBorrar = viewChild<ElementRef<HTMLButtonElement>>('noBorrar');
  private readonly botonesBorrar = viewChildren<ElementRef<HTMLButtonElement>>('botonBorrar');

  // Se filtra en el navegador sobre la lista del GET, así se mantiene el orden del servidor
  protected readonly librosVisibles = computed(() => {
    const filtro = this.filtro();
    return filtro ? this.libros().filter((libro) => libro.estado === filtro) : this.libros();
  });

  constructor() {
    this.cargar();

    // Al abrir la pregunta, el foco va a «No, dejarlo»: es la salida segura
    effect(() => this.botonNoBorrar()?.nativeElement.focus());

    // Al cancelar, el foco vuelve a la × de ese libro cuando se ha vuelto a pintar
    effect(() => {
      const id = this.focoEnBorrar();
      const boton = this.botonesBorrar().find((b) => b.nativeElement.dataset['id'] === String(id));
      if (id !== null && boton) {
        boton.nativeElement.focus();
        this.focoEnBorrar.set(null);
      }
    });
  }

  // Vuelve a pedir la lista al servidor: así un libro nuevo sale en el orden que decide el GET
  protected cargar(): void {
    this.libroService.listar().subscribe((libros) => {
      this.libros.set(libros);
      this.cargado.set(true);
    });
  }

  // Tras añadir o editar: el formulario vuelve a «Añadir libro» y se pide la lista otra vez
  protected alGuardar(): void {
    this.libroEditando.set(null);
    this.cargar();
  }

  // Set nuevo (no add sobre el mismo) para que la señal avise del cambio
  protected portadaFalla(isbn: string): void {
    this.sinPortada.update((s) => new Set(s).add(isbn));
  }

  protected pedirBorrar(libro: Libro): void {
    this.errorBorrar.set(null);
    this.aviso.set(null);
    this.libroABorrar.set(libro.id);
  }

  protected cancelarBorrar(id: number): void {
    this.libroABorrar.set(null);
    this.errorBorrar.set(null);
    this.focoEnBorrar.set(id);
  }

  protected confirmarBorrar(libro: Libro): void {
    this.borrando.set(true);
    this.libroService.eliminar(libro.id).subscribe({
      next: () => this.alBorrar(libro, `Se ha eliminado «${libro.titulo}»`),
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          // Ya lo había borrado otro (por ejemplo, desde otra pestaña): se quita de la lista igual
          this.alBorrar(libro, 'Ese libro ya no existe');
        } else {
          this.borrando.set(false);
          this.errorBorrar.set('No se ha podido eliminar. Comprueba la conexión con el servidor.');
        }
      },
    });
  }

  // El libro ya no está: se cierra la pregunta, se avisa y se pide la lista otra vez
  private alBorrar(libro: Libro, aviso: string): void {
    this.borrando.set(false);
    this.libroABorrar.set(null);
    if (this.libroEditando()?.id === libro.id) {
      this.libroEditando.set(null);
    }
    this.aviso.set(aviso);
    this.cargar();
  }
}
