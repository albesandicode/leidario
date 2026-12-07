import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LibroForm } from './libro-form';

const URL = 'http://192.168.1.51:8080/api/libros';

describe('LibroForm', () => {
  let fixture: ComponentFixture<LibroForm>;
  let http: HttpTestingController;
  let pantalla: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LibroForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LibroForm);
    http = TestBed.inject(HttpTestingController);
    pantalla = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function campo<T extends HTMLElement>(id: string): T {
    return pantalla.querySelector<T>(`#${id}`)!;
  }

  function escribir(id: string, valor: string): void {
    const elemento = campo<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(id);
    elemento.value = valor;
    elemento.dispatchEvent(new Event(elemento instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  async function pulsarGuardar(): Promise<void> {
    pantalla.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('sin título avisa, no envía nada y conserva lo escrito', async () => {
    escribir('autor', 'Patrick Rothfuss');
    escribir('estado', 'LEIDO');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain('Un libro no puede ir sin título');
    http.expectNone(URL);
    expect(campo<HTMLInputElement>('autor').value).toBe('Patrick Rothfuss');
    expect(campo<HTMLSelectElement>('estado').value).toBe('LEIDO');
  });

  it('con un título de solo espacios también avisa', async () => {
    escribir('titulo', '   ');
    escribir('estado', 'LEIDO');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain('Un libro no puede ir sin título');
    http.expectNone(URL);
  });

  it('sin estado avisa, no envía nada y conserva lo escrito', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('comentario', 'Muy bueno.');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain('Un libro no puede ir sin estado');
    http.expectNone(URL);
    expect(campo<HTMLInputElement>('titulo').value).toBe('El nombre del viento');
    expect(campo<HTMLTextAreaElement>('comentario').value).toBe('Muy bueno.');
  });

  it('con título y estado envía el POST, avisa de que se ha guardado y vacía el formulario', async () => {
    let avisos = 0;
    fixture.componentInstance.guardado.subscribe(() => avisos++);
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'QUIERO_LEER');

    await pulsarGuardar();

    const peticion = http.expectOne(URL);
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      titulo: 'El nombre del viento',
      autor: null,
      estado: 'QUIERO_LEER',
      fechaFin: null,
      nota: null,
      comentario: null,
    });

    peticion.flush({ id: 1, ...peticion.request.body });
    await fixture.whenStable();

    expect(avisos).toBe(1);
    expect(campo<HTMLInputElement>('titulo').value).toBe('');
  });

  it('si el servidor responde 400 enseña su mensaje y no borra nada', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'LEIDO');

    await pulsarGuardar();

    http
      .expectOne(URL)
      .flush({ mensaje: 'Un libro no puede ir sin estado' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(pantalla.textContent).toContain('Un libro no puede ir sin estado');
    expect(campo<HTMLInputElement>('titulo').value).toBe('El nombre del viento');
    expect(campo<HTMLSelectElement>('estado').value).toBe('LEIDO');
  });
});
