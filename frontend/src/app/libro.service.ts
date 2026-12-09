import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { Libro, NuevoLibro } from './libro';

@Service()
export class LibroService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/libros`;

  listar(): Observable<Libro[]> {
    return this.http.get<Libro[]>(this.url);
  }

  guardar(libro: NuevoLibro): Observable<Libro> {
    return this.http.post<Libro>(this.url, libro);
  }
}
