import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Libro } from './libro';
import { LibroForm } from './libro-form';
import { LibroService } from './libro.service';

@Component({
  imports: [RouterOutlet, LibroForm],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly libroService = inject(LibroService);
  protected readonly libros = signal<Libro[]>([]);

  constructor() {
    this.cargar();
  }

  // Vuelve a pedir la lista al servidor: así un libro nuevo sale en el orden que decide el GET
  protected cargar(): void {
    this.libroService.listar().subscribe((libros) => this.libros.set(libros));
  }
}
