import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Mis libros');
  });

  it('al guardar un libro vuelve a pedir la lista y lo enseña sin recargar', async () => {
    const url = 'http://192.168.1.51:8080/api/libros';
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    const compiled = fixture.nativeElement as HTMLElement;

    http.expectOne(url).flush([]);
    await fixture.whenStable();
    expect(compiled.querySelectorAll('ul.libros li').length).toBe(0);

    const titulo = compiled.querySelector<HTMLInputElement>('#titulo')!;
    titulo.value = 'El nombre del viento';
    titulo.dispatchEvent(new Event('input'));
    const estado = compiled.querySelector<HTMLSelectElement>('#estado')!;
    estado.value = 'LEYENDO';
    estado.dispatchEvent(new Event('change'));
    compiled.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const nuevo = {
      id: 1,
      titulo: 'El nombre del viento',
      autor: null,
      estado: 'LEYENDO',
      fechaFin: null,
      nota: null,
      comentario: null,
    };
    http.expectOne({ method: 'POST', url }).flush(nuevo);
    http.expectOne({ method: 'GET', url }).flush([nuevo]);
    await fixture.whenStable();

    const libros = compiled.querySelectorAll('ul.libros li');
    expect(libros.length).toBe(1);
    expect(libros[0].querySelector('h2')?.textContent).toContain('El nombre del viento');
    http.verify();
  });
});
