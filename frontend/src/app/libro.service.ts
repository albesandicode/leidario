import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Libro } from './libro';

@Service()
export class LibroService {
  private readonly http = inject(HttpClient);
  private readonly url = 'http://localhost:8080/api/libros';

  listar(): Observable<Libro[]> {
    return this.http.get<Libro[]>(this.url);
  }
}
