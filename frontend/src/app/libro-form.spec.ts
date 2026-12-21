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
      isbn: null,
    });

    peticion.flush({ id: 1, ...peticion.request.body });
    await fixture.whenStable();

    expect(avisos).toBe(1);
    expect(campo<HTMLInputElement>('titulo').value).toBe('');
  });

  it('si el servidor responde 400 enseña su mensaje y no borra nada', async () => {
    escribir('titulo', 'El nombre del viento');
    // LEYENDO y no LEIDO: un libro leído sin nota ya no llega a enviarse
    escribir('estado', 'LEYENDO');

    await pulsarGuardar();

    http
      .expectOne(URL)
      .flush({ mensaje: 'Un libro no puede ir sin estado' }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(pantalla.textContent).toContain('Un libro no puede ir sin estado');
    expect(campo<HTMLInputElement>('titulo').value).toBe('El nombre del viento');
    expect(campo<HTMLSelectElement>('estado').value).toBe('LEYENDO');
  });

  it('con nota 3.5 avisa de que tiene que ser un entero del 1 al 5 y no envía nada', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'LEIDO');
    escribir('nota', '3.5');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain('La nota tiene que ser un número entero del 1 al 5');
    http.expectNone(URL);
  });

  it('«Leído» sin nota avisa y no envía nada; con nota 4 ya se envía', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'LEIDO');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain('Un libro leído tiene que llevar nota');
    http.expectNone(URL);

    escribir('nota', '4');
    await pulsarGuardar();

    const peticion = http.expectOne({ method: 'POST', url: URL });
    expect(peticion.request.body.nota).toBe(4);
    peticion.flush({ id: 1, ...peticion.request.body });
  });

  it('con ISBN 12345 avisa del formato y no envía nada', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'LEYENDO');
    escribir('isbn', '12345');

    await pulsarGuardar();

    expect(pantalla.textContent).toContain(
      'El ISBN tiene que tener 10 o 13 cifras; el de 10 puede acabar en X',
    );
    http.expectNone(URL);
  });

  it('un ISBN de 10 acabado en X va en el POST', async () => {
    escribir('titulo', 'El nombre del viento');
    escribir('estado', 'LEYENDO');
    escribir('isbn', '080442957X');

    await pulsarGuardar();

    const peticion = http.expectOne({ method: 'POST', url: URL });
    expect(peticion.request.body.isbn).toBe('080442957X');
    peticion.flush({ id: 1, ...peticion.request.body });
  });

  describe('editando un libro', () => {
    const libro = {
      id: 7,
      titulo: 'El nombre del viento',
      autor: 'Patrick Rothfuss',
      estado: 'LEIDO' as const,
      fechaFin: '2026-11-10',
      nota: 5,
      comentario: 'Muy bueno.',
      isbn: '9780756404741',
    };

    async function abrirParaEditar(): Promise<void> {
      fixture.componentRef.setInput('libro', libro);
      await fixture.whenStable();
    }

    it('sale «Editar libro» con los 6 datos del libro en el formulario', async () => {
      await abrirParaEditar();

      expect(pantalla.querySelector('h2')?.textContent).toContain('Editar libro');
      expect(campo<HTMLInputElement>('titulo').value).toBe('El nombre del viento');
      expect(campo<HTMLInputElement>('autor').value).toBe('Patrick Rothfuss');
      expect(campo<HTMLSelectElement>('estado').value).toBe('LEIDO');
      expect(campo<HTMLInputElement>('fechaFin').value).toBe('2026-11-10');
      expect(campo<HTMLInputElement>('nota').value).toBe('5');
      expect(campo<HTMLTextAreaElement>('comentario').value).toBe('Muy bueno.');
      expect(campo<HTMLInputElement>('isbn').value).toBe('9780756404741');
    });

    it('al guardar manda un PUT a su id con los 6 datos y avisa de que se ha guardado', async () => {
      let avisos = 0;
      fixture.componentInstance.guardado.subscribe(() => avisos++);
      await abrirParaEditar();
      escribir('nota', '4');

      await pulsarGuardar();

      const peticion = http.expectOne(`${URL}/7`);
      expect(peticion.request.method).toBe('PUT');
      expect(peticion.request.body).toEqual({
        titulo: 'El nombre del viento',
        autor: 'Patrick Rothfuss',
        estado: 'LEIDO',
        fechaFin: '2026-11-10',
        nota: 4,
        comentario: 'Muy bueno.',
        isbn: '9780756404741',
      });

      peticion.flush({ id: 7, ...peticion.request.body });
      await fixture.whenStable();

      expect(avisos).toBe(1);
    });
  });
});
