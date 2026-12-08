import { Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FiltroEstados } from './filtro-estados';
import { EstadoLibro, Libro } from './libro';
import { LibroForm } from './libro-form';
import { LibroService } from './libro.service';

@Component({
  imports: [RouterOutlet, LibroForm, FiltroEstados],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly libroService = inject(LibroService);
  protected readonly libros = signal<Libro[]>([]);

  // null = «Todos»
  protected readonly filtro = signal<EstadoLibro | null>(null);

  // Se filtra en el navegador sobre la lista del GET, así se mantiene el orden del servidor
  protected readonly librosVisibles = computed(() => {
    const filtro = this.filtro();
    return filtro ? this.libros().filter((libro) => libro.estado === filtro) : this.libros();
  });

  constructor() {
    this.cargar();
  }

  // Vuelve a pedir la lista al servidor: así un libro nuevo sale en el orden que decide el GET
  protected cargar(): void {
    this.libroService.listar().subscribe((libros) => this.libros.set(libros));
  }
}
