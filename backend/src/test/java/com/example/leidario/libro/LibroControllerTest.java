package com.example.leidario.libro;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

// Solo carga la capa web (LibroController): sin base de datos
@WebMvcTest(LibroController.class)
class LibroControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private LibroService libroService;

	@Test
	void postGuardaElLibroYDevuelveTodosSusDatos() throws Exception {
		when(libroService.guardar(any(Libro.class))).thenReturn(libroDePrueba());

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "autor": "Patrick Rothfuss",
				  "estado": "LEIDO",
				  "fechaFin": "2026-11-10",
				  "nota": 5,
				  "comentario": "Muy bueno."
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.titulo").value("El nombre del viento"))
				.andExpect(jsonPath("$.autor").value("Patrick Rothfuss"))
				.andExpect(jsonPath("$.estado").value("LEIDO"))
				.andExpect(jsonPath("$.fechaFin").value("2026-11-10"))
				.andExpect(jsonPath("$.nota").value(5))
				.andExpect(jsonPath("$.comentario").value("Muy bueno."));

		// El controlador pasa al servicio el libro con los datos del JSON
		ArgumentCaptor<Libro> captor = ArgumentCaptor.forClass(Libro.class);
		verify(libroService).guardar(captor.capture());
		Libro recibido = captor.getValue();
		assertThat(recibido.getTitulo()).isEqualTo("El nombre del viento");
		assertThat(recibido.getAutor()).isEqualTo("Patrick Rothfuss");
		assertThat(recibido.getEstado()).isEqualTo(EstadoLibro.LEIDO);
		assertThat(recibido.getFechaFin()).isEqualTo(LocalDate.of(2026, 11, 10));
		assertThat(recibido.getNota()).isEqualTo(5);
		assertThat(recibido.getComentario()).isEqualTo("Muy bueno.");
	}

	@Test
	void getDevuelveLaListaConElLibroDePrueba() throws Exception {
		when(libroService.listar()).thenReturn(List.of(libroDePrueba()));

		mockMvc.perform(get("/api/libros"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(1))
				.andExpect(jsonPath("$[0].titulo").value("El nombre del viento"))
				.andExpect(jsonPath("$[0].autor").value("Patrick Rothfuss"))
				.andExpect(jsonPath("$[0].estado").value("LEIDO"))
				.andExpect(jsonPath("$[0].fechaFin").value("2026-11-10"))
				.andExpect(jsonPath("$[0].nota").value(5))
				.andExpect(jsonPath("$[0].comentario").value("Muy bueno."));
	}

	@Test
	void postSinTituloDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "autor": "Patrick Rothfuss",
				  "estado": "LEIDO",
				  "nota": 5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro no puede ir sin título"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void postConNota7Devuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 7
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("La nota tiene que ser un número entero del 1 al 5"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void postConLibroValidoLoGuarda() throws Exception {
		when(libroService.guardar(any(Libro.class))).thenReturn(libroDePrueba());

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.titulo").value("El nombre del viento"));

		verify(libroService).guardar(any(Libro.class));
	}

	@Test
	void getDevuelveLosLibrosOrdenadosPorEstadoYFecha() throws Exception {
		// El servicio los devuelve por id (A..G); el controlador debe ordenarlos
		when(libroService.listar()).thenReturn(List.of(
				libro(1L, "A", EstadoLibro.LEIDO, LocalDate.of(2026, 3, 10)),
				libro(2L, "B", EstadoLibro.QUIERO_LEER, null),
				libro(3L, "C", EstadoLibro.LEYENDO, null),
				libro(4L, "D", EstadoLibro.LEIDO, null),
				libro(5L, "E", EstadoLibro.QUIERO_LEER, null),
				libro(6L, "F", EstadoLibro.LEIDO, LocalDate.of(2026, 10, 1)),
				libro(7L, "G", EstadoLibro.LEYENDO, null)));

		mockMvc.perform(get("/api/libros"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].titulo").value(
						contains("C", "G", "F", "A", "D", "E", "B")));
	}

	private Libro libro(Long id, String titulo, EstadoLibro estado, LocalDate fechaFin) {
		Libro libro = new Libro();
		ReflectionTestUtils.setField(libro, "id", id);
		libro.setTitulo(titulo);
		libro.setEstado(estado);
		libro.setFechaFin(fechaFin);
		return libro;
	}

	private Libro libroDePrueba() {
		Libro libro = new Libro();
		// Libro no tiene setId (el id lo pone la base de datos), así que se asigna por reflexión
		ReflectionTestUtils.setField(libro, "id", 1L);
		libro.setTitulo("El nombre del viento");
		libro.setAutor("Patrick Rothfuss");
		libro.setEstado(EstadoLibro.LEIDO);
		libro.setFechaFin(LocalDate.of(2026, 11, 10));
		libro.setNota(5);
		libro.setComentario("Muy bueno.");
		return libro;
	}

	@Test
	void postSinEstadoDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "nota": 5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro no puede ir sin estado"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void postConEspaciosEnElTituloDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": " ",
				  "estado": "LEIDO",
				  "nota": 5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro no puede ir sin título"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void postConNotaConDecimalesDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 3.5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("La nota tiene que ser un número entero del 1 al 5"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void postConEstadoInventadoDevuelve400YNoGuardaAunqueFalteElTitulo() throws Exception {
		// Sin título a propósito: si Jackson no puede leer el JSON, manda el error de ese campo
		String json = """
				{
				  "estado": "FOO",
				  "nota": 5
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("El estado tiene que ser LEIDO, LEYENDO o QUIERO_LEER"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void putConLibroValidoDevuelve200YElLibroEditado() throws Exception {
		Libro editado = libro(1L, "El temor de un hombre sabio", EstadoLibro.LEYENDO, null);
		when(libroService.editar(eq(1L), any(Libro.class))).thenReturn(Optional.of(editado));

		String json = """
				{
				  "titulo": "El temor de un hombre sabio",
				  "estado": "LEYENDO"
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.titulo").value("El temor de un hombre sabio"))
				.andExpect(jsonPath("$.estado").value("LEYENDO"));

		verify(libroService).editar(eq(1L), any(Libro.class));
	}

	@Test
	void putConIdQueNoExisteDevuelve404() throws Exception {
		when(libroService.editar(eq(99L), any(Libro.class))).thenReturn(Optional.empty());

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 5
				}
				""";

		mockMvc.perform(put("/api/libros/99")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.mensaje").value("No existe ningún libro con id 99"));
	}

	@Test
	void putSinTituloDevuelve400YNoEdita() throws Exception {
		String json = """
				{
				  "estado": "LEIDO"
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro no puede ir sin título"));

		verify(libroService, never()).editar(any(), any());
	}

	@Test
	void putConNotaConDecimalesDevuelve400YNoEdita() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 3.5
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("La nota tiene que ser un número entero del 1 al 5"));

		verify(libroService, never()).editar(any(), any());
	}

	@Test
	void putSinEstadoDevuelve400YNoEdita() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "nota": 5
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro no puede ir sin estado"));

		verify(libroService, never()).editar(any(), any());
	}

	@Test
	void postLeidoSinNotaDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO"
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro leído tiene que llevar nota"));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void putLeidoSinNotaDevuelve400YNoEdita() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO"
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value("Un libro leído tiene que llevar nota"));

		verify(libroService, never()).editar(any(), any());
	}

	@Test
	void deleteDevuelve200YElLibroEliminado() throws Exception {
		when(libroService.eliminar(eq(1L))).thenReturn(Optional.of(libroDePrueba()));

		mockMvc.perform(delete("/api/libros/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.titulo").value("El nombre del viento"))
				.andExpect(jsonPath("$.autor").value("Patrick Rothfuss"))
				.andExpect(jsonPath("$.estado").value("LEIDO"))
				.andExpect(jsonPath("$.fechaFin").value("2026-11-10"))
				.andExpect(jsonPath("$.nota").value(5))
				.andExpect(jsonPath("$.comentario").value("Muy bueno."));

		verify(libroService).eliminar(eq(1L));
	}

	@Test
	void deleteConIdQueNoExisteDevuelve404() throws Exception {
		when(libroService.eliminar(eq(99L))).thenReturn(Optional.empty());

		mockMvc.perform(delete("/api/libros/99"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.mensaje").value("No existe ningún libro con id 99"));

		verify(libroService).eliminar(eq(99L));
	}

	private static final String MENSAJE_ISBN = "El ISBN tiene que tener 10 o 13 cifras; el de 10 puede acabar en X";

	@Test
	void postConIsbnDe13CifrasLoGuardaYLoDevuelve() throws Exception {
		Libro guardado = libroDePrueba();
		guardado.setIsbn("9780756404741");
		when(libroService.guardar(any(Libro.class))).thenReturn(guardado);

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEIDO",
				  "nota": 5,
				  "isbn": "9780756404741"
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.isbn").value("9780756404741"));

		verify(libroService).guardar(any(Libro.class));
	}

	@Test
	void postConIsbnDe10AcabadoEnXLoGuarda() throws Exception {
		when(libroService.guardar(any(Libro.class))).thenReturn(libroDePrueba());

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEYENDO",
				  "isbn": "080442957X"
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated());

		verify(libroService).guardar(any(Libro.class));
	}

	@Test
	void postConIsbnVacioLoGuarda() throws Exception {
		when(libroService.guardar(any(Libro.class))).thenReturn(libroDePrueba());

		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEYENDO",
				  "isbn": ""
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated());

		verify(libroService).guardar(any(Libro.class));
	}

	@Test
	void postConIsbnDe11CifrasDevuelve400YNoGuarda() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEYENDO",
				  "isbn": "97807564047"
				}
				""";

		mockMvc.perform(post("/api/libros")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value(MENSAJE_ISBN));

		verify(libroService, never()).guardar(any(Libro.class));
	}

	@Test
	void putConXEnMedioDelIsbnDevuelve400YNoEdita() throws Exception {
		String json = """
				{
				  "titulo": "El nombre del viento",
				  "estado": "LEYENDO",
				  "isbn": "12345X7890"
				}
				""";

		mockMvc.perform(put("/api/libros/1")
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.mensaje").value(MENSAJE_ISBN));

		verify(libroService, never()).editar(any(), any());
	}
}
