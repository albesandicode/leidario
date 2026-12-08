import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Libro, NuevoLibro } from './libro';

@Service()
export class LibroService {
  private readonly http = inject(HttpClient);
  // IP del PC en la red de casa: así el móvil también llega al servidor (localhost sería el propio móvil)
  private readonly url = 'http://192.168.1.51:8080/api/libros';

  listar(): Observable<Libro[]> {
    return this.http.get<Libro[]>(this.url);
  }

  guardar(libro: NuevoLibro): Observable<Libro> {
    return this.http.post<Libro>(this.url, libro);
  }

  // Reemplaza los 6 datos del libro con ese id
  editar(id: number, libro: NuevoLibro): Observable<Libro> {
    return this.http.put<Libro>(`${this.url}/${id}`, libro);
  }

  // Borra el libro con ese id; el servidor responde con el libro borrado
  eliminar(id: number): Observable<Libro> {
    return this.http.delete<Libro>(`${this.url}/${id}`);
  }
}
