import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
    expect(compiled.querySelectorAll('ul.libros li h2').length).toBe(0);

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

  it('al pulsar el título de un libro se abre relleno; al guardar hace PUT y enseña los datos nuevos', async () => {
    const url = 'http://192.168.1.51:8080/api/libros';
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(App);
    const compiled = fixture.nativeElement as HTMLElement;
    const libro = {
      id: 3,
      titulo: 'El nombre del viento',
      autor: null,
      estado: 'LEYENDO',
      fechaFin: null,
      nota: null,
      comentario: null,
    };

    http.expectOne(url).flush([libro]);
    await fixture.whenStable();

    compiled.querySelector<HTMLButtonElement>('ul.libros li h2 button')!.click();
    await fixture.whenStable();

    expect(compiled.querySelector('form h2')?.textContent).toContain('Editar libro');
    const titulo = compiled.querySelector<HTMLInputElement>('#titulo')!;
    expect(titulo.value).toBe('El nombre del viento');
    expect(compiled.querySelector<HTMLSelectElement>('#estado')!.value).toBe('LEYENDO');

    titulo.value = 'El temor de un hombre sabio';
    titulo.dispatchEvent(new Event('input'));
    compiled.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    const editado = { ...libro, titulo: 'El temor de un hombre sabio' };
    http.expectOne({ method: 'PUT', url: `${url}/3` }).flush(editado);
    http.expectOne({ method: 'GET', url }).flush([editado]);
    await fixture.whenStable();

    expect(compiled.querySelector('ul.libros li h2')?.textContent).toContain('El temor de un hombre sabio');
    // Tras guardar, el formulario vuelve a ser el de añadir
    expect(compiled.querySelector('form h2')?.textContent).toContain('Añadir libro');
    http.verify();
  });

  describe('eliminar un libro', () => {
    const url = 'http://192.168.1.51:8080/api/libros';
    const libro = {
      id: 3,
      titulo: 'El nombre del viento',
      autor: null,
      estado: 'LEYENDO',
      fechaFin: null,
      nota: null,
      comentario: null,
    };

    let fixture: ComponentFixture<App>;
    let http: HttpTestingController;
    let pantalla: HTMLElement;

    // Abre la pantalla con el libro de prueba y pulsa su ×
    async function pulsarLaX(): Promise<void> {
      http = TestBed.inject(HttpTestingController);
      fixture = TestBed.createComponent(App);
      pantalla = fixture.nativeElement as HTMLElement;
      http.expectOne(url).flush([libro]);
      await fixture.whenStable();

      pantalla.querySelector<HTMLButtonElement>('[aria-label="Eliminar El nombre del viento"]')!.click();
      await fixture.whenStable();
    }

    function boton(texto: string): HTMLButtonElement {
      return [...pantalla.querySelectorAll<HTMLButtonElement>('ul.libros button')].find(
        (b) => b.textContent?.trim() === texto,
      )!;
    }

    it('al pulsar la × la tarjeta pregunta, el foco va a «No, dejarlo» y no se borra nada', async () => {
      await pulsarLaX();

      expect(pantalla.querySelector('ul.libros li')?.textContent).toContain(
        '¿Eliminar «El nombre del viento»?',
      );
      expect(document.activeElement).toBe(boton('No, dejarlo'));
      http.expectNone({ method: 'DELETE' });
      http.verify();
    });

    it('con «No, dejarlo» el libro sigue en la lista y no se manda ningún DELETE', async () => {
      await pulsarLaX();

      boton('No, dejarlo').click();
      await fixture.whenStable();

      expect(pantalla.querySelector('ul.libros li h2')?.textContent).toContain('El nombre del viento');
      expect(pantalla.textContent).not.toContain('¿Eliminar');
      // El foco vuelve a la × de ese libro
      expect(document.activeElement?.getAttribute('aria-label')).toBe('Eliminar El nombre del viento');
      http.expectNone({ method: 'DELETE' });
      http.verify();
    });

    it('con «Sí, eliminar» manda el DELETE, vuelve a pedir la lista y el libro ya no está', async () => {
      await pulsarLaX();

      boton('Sí, eliminar').click();
      await fixture.whenStable();

      http.expectOne({ method: 'DELETE', url: `${url}/3` }).flush(libro);
      http.expectOne({ method: 'GET', url }).flush([]);
      await fixture.whenStable();

      expect(pantalla.querySelectorAll('ul.libros li h2').length).toBe(0);
      expect(pantalla.querySelector('[role="status"]')?.textContent).toContain(
        'Se ha eliminado «El nombre del viento»',
      );
      http.verify();
    });

    it('si el servidor responde 404, avisa de que ya no existe y vuelve a pedir la lista', async () => {
      await pulsarLaX();

      boton('Sí, eliminar').click();
      await fixture.whenStable();

      http
        .expectOne({ method: 'DELETE', url: `${url}/3` })
        .flush({ mensaje: 'No existe ningún libro con id 3' }, { status: 404, statusText: 'Not Found' });
      http.expectOne({ method: 'GET', url }).flush([]);
      await fixture.whenStable();

      expect(pantalla.querySelector('[role="status"]')?.textContent).toContain('Ese libro ya no existe');
      expect(pantalla.querySelectorAll('ul.libros li h2').length).toBe(0);
      http.verify();
    });
  });

  describe('filtro por estado', () => {
    const url = 'http://192.168.1.51:8080/api/libros';

    function libro(id: number, titulo: string, estado: string) {
      return { id, titulo, autor: null, estado, fechaFin: null, nota: null, comentario: null };
    }

    const librosDePrueba = [
      libro(1, 'Leyendo A', 'LEYENDO'),
      libro(2, 'Leyendo B', 'LEYENDO'),
      libro(3, 'Leído C', 'LEIDO'),
      libro(4, 'Quiero leer D', 'QUIERO_LEER'),
    ];

    let fixture: ComponentFixture<App>;

    // Abre la pantalla con la lista que devuelve el GET
    async function abrir(libros: unknown[]): Promise<HTMLElement> {
      const http = TestBed.inject(HttpTestingController);
      fixture = TestBed.createComponent(App);
      http.expectOne(url).flush(libros);
      await fixture.whenStable();
      return fixture.nativeElement as HTMLElement;
    }

    function boton(pantalla: HTMLElement, texto: string): HTMLButtonElement {
      return [...pantalla.querySelectorAll<HTMLButtonElement>('[aria-label="Filtrar por estado"] button')]
        .find((b) => b.textContent?.trim() === texto)!;
    }

    async function pulsar(pantalla: HTMLElement, texto: string): Promise<void> {
      boton(pantalla, texto).click();
      await fixture.whenStable();
    }

    function titulos(pantalla: HTMLElement): string[] {
      return [...pantalla.querySelectorAll('ul.libros li h2')].map((h2) => h2.textContent!.trim());
    }

    it('al abrir, «Todos» está activo y se ven todos los libros', async () => {
      const pantalla = await abrir(librosDePrueba);

      expect(boton(pantalla, 'Todos').getAttribute('aria-pressed')).toBe('true');
      for (const texto of ['Quiero leer', 'Leyendo', 'Leído']) {
        expect(boton(pantalla, texto).getAttribute('aria-pressed')).toBe('false');
      }
      expect(titulos(pantalla)).toEqual(['Leyendo A', 'Leyendo B', 'Leído C', 'Quiero leer D']);
    });

    it('al pulsar «Leyendo» solo salen los libros que se están leyendo', async () => {
      const pantalla = await abrir(librosDePrueba);

      await pulsar(pantalla, 'Leyendo');

      expect(titulos(pantalla)).toEqual(['Leyendo A', 'Leyendo B']);
      expect(boton(pantalla, 'Leyendo').getAttribute('aria-pressed')).toBe('true');
      expect(boton(pantalla, 'Todos').getAttribute('aria-pressed')).toBe('false');
    });

    it('«Leído» y «Quiero leer» dejan solo los libros de su estado', async () => {
      const pantalla = await abrir(librosDePrueba);

      await pulsar(pantalla, 'Leído');
      expect(titulos(pantalla)).toEqual(['Leído C']);

      await pulsar(pantalla, 'Quiero leer');
      expect(titulos(pantalla)).toEqual(['Quiero leer D']);
    });

    it('al volver a «Todos» salen otra vez todos los libros', async () => {
      const pantalla = await abrir(librosDePrueba);

      await pulsar(pantalla, 'Leído');
      await pulsar(pantalla, 'Todos');

      expect(titulos(pantalla)).toEqual(['Leyendo A', 'Leyendo B', 'Leído C', 'Quiero leer D']);
      expect(boton(pantalla, 'Todos').getAttribute('aria-pressed')).toBe('true');
    });

    it('si no hay libros del estado elegido, lo dice', async () => {
      const pantalla = await abrir([libro(1, 'Leyendo A', 'LEYENDO')]);

      await pulsar(pantalla, 'Leído');

      expect(titulos(pantalla)).toEqual([]);
      expect(pantalla.querySelector('ul.libros')?.textContent).toContain('No hay libros con este estado.');
    });

    it('la tarjeta muestra el estado con su texto, no el valor del enum', async () => {
      const pantalla = await abrir([libro(3, 'Leído C', 'LEIDO')]);

      const estado = pantalla.querySelector('ul.libros li dt:nth-of-type(2) + dd')!.textContent!.trim();
      expect(estado).toBe('Leído');
    });

    it('la tarjeta muestra la fecha de fin como dd/MM/yyyy', async () => {
      const pantalla = await abrir([{ ...libro(3, 'Leído C', 'LEIDO'), fechaFin: '2026-12-17' }]);

      const fecha = pantalla.querySelector('ul.libros li dt:nth-of-type(3) + dd')!.textContent!.trim();
      expect(fecha).toBe('17/12/2026');
    });

    it('si el libro no tiene fecha de fin, la tarjeta muestra «—»', async () => {
      const pantalla = await abrir([libro(1, 'Leyendo A', 'LEYENDO')]);

      const fecha = pantalla.querySelector('ul.libros li dt:nth-of-type(3) + dd')!.textContent!.trim();
      expect(fecha).toBe('—');
    });

    it('sin ningún libro, la lista dice «Aún no hay libros que mostrar.»', async () => {
      const pantalla = await abrir([]);

      expect(pantalla.querySelector('ul.libros')?.textContent?.trim()).toBe('Aún no hay libros que mostrar.');
    });

    it('sin ningún libro y con un filtro pulsado, sigue diciendo «Aún no hay libros que mostrar.»', async () => {
      const pantalla = await abrir([]);

      await pulsar(pantalla, 'Leyendo');

      expect(pantalla.querySelector('ul.libros')?.textContent?.trim()).toBe('Aún no hay libros que mostrar.');
    });

    it('con ISBN, la tarjeta pide la portada a Open Library', async () => {
      const pantalla = await abrir([{ ...libro(1, 'Leyendo A', 'LEYENDO'), isbn: '9780756404741' }]);

      const img = pantalla.querySelector<HTMLImageElement>('ul.libros li img.portada')!;
      expect(img.getAttribute('src')).toBe(
        'https://covers.openlibrary.org/b/isbn/9780756404741-M.jpg?default=false',
      );
      expect(img.alt).toBe('Portada de Leyendo A');
    });

    it('sin ISBN, la tarjeta dice «Este libro no tiene portada.» y no hay imagen', async () => {
      const pantalla = await abrir([libro(1, 'Leyendo A', 'LEYENDO')]);

      expect(pantalla.querySelector('ul.libros li img')).toBeNull();
      expect(pantalla.querySelector('ul.libros li')?.textContent).toContain('Este libro no tiene portada.');
    });

    it('si la portada no carga, se quita la imagen y sale el texto', async () => {
      const pantalla = await abrir([{ ...libro(1, 'Leyendo A', 'LEYENDO'), isbn: '9999999999999' }]);

      pantalla.querySelector('ul.libros li img.portada')!.dispatchEvent(new Event('error'));
      await fixture.whenStable();

      expect(pantalla.querySelector('ul.libros li img')).toBeNull();
      expect(pantalla.querySelector('ul.libros li')?.textContent).toContain('Este libro no tiene portada.');
    });

    it('mientras el GET no ha respondido, la lista no dice nada', () => {
      fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('ul.libros')?.textContent?.trim()).toBe('');
    });
  });
});
