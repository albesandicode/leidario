import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Libro } from './libro';

@Service()
export class LibroService {
  private readonly http = inject(HttpClient);
  // IP del PC en la red de casa: así el móvil también llega al servidor (localhost sería el propio móvil)
  private readonly url = 'http://192.168.1.51:8080/api/libros';

  listar(): Observable<Libro[]> {
    return this.http.get<Libro[]>(this.url);
  }
}
