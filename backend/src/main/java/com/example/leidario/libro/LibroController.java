package com.example.leidario.libro;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import tools.jackson.core.JacksonException;

// CORS: solo el front de Angular puede leer las respuestas desde el navegador.
// El origen sale de la variable de entorno CORS_ORIGINS (en Render, el dominio del front);
// si no existe, http://localhost:4200. Se pueden poner varios separados por comas, por ejemplo
// CORS_ORIGINS=http://localhost:4200,http://192.168.1.51:4200 para probar en el móvil en casa
@CrossOrigin(origins = "${CORS_ORIGINS:http://localhost:4200}")
@RestController
@RequestMapping("/api/libros")
public class LibroController {

	// Si fallan varios campos, se informa del primero en este orden.
	// leidoConNota es la regla «Leído sin nota» (isLeidoConNota en Libro); tiene que estar en la lista
	// porque un campo que no está da -1 y ganaría a todos
	private static final List<String> ORDEN_CAMPOS = List.of("titulo", "estado", "nota", "leidoConNota", "isbn");

	private final LibroService libroService;

	public LibroController(LibroService libroService) {
		this.libroService = libroService;
	}

	// @Valid: si el libro no cumple las reglas de Libro, no se llega a llamar al servicio
	// 201 Created: el POST crea un libro nuevo
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public Libro guardar(@Valid @RequestBody Libro libro) {
		return libroService.guardar(libro);
	}

	// Edita el libro con el id de la URL; @Valid aplica las mismas reglas que al crear.
	// Si llega un id en el cuerpo se ignora (READ_ONLY en Libro)
	@PutMapping("/{id}")
	public Libro editar(@PathVariable Long id, @Valid @RequestBody Libro libro) {
		return libroService.editar(id, libro).orElseThrow(() -> new LibroNoEncontradoException(id));
	}

	// Borra el libro con el id de la URL y responde 200 con el libro que se ha borrado
	@DeleteMapping("/{id}")
	public Libro eliminar(@PathVariable Long id) {
		return libroService.eliminar(id).orElseThrow(() -> new LibroNoEncontradoException(id));
	}

	// Id que no existe → 404 con { "mensaje": "..." }, el mismo formato que los 400
	@ExceptionHandler(LibroNoEncontradoException.class)
	@ResponseStatus(HttpStatus.NOT_FOUND)
	public Map<String, String> libroNoEncontrado(LibroNoEncontradoException ex) {
		return Map.of("mensaje", ex.getMessage());
	}

	// Orden de la lista: primero los LEYENDO, luego los LEIDO y al final los QUIERO_LEER
	private static final List<EstadoLibro> ORDEN_ESTADOS =
			List.of(EstadoLibro.LEYENDO, EstadoLibro.LEIDO, EstadoLibro.QUIERO_LEER);

	@GetMapping
	public List<Libro> listar() {
		return libroService.listar().stream()
				.sorted(Comparator.comparingInt((Libro libro) -> ORDEN_ESTADOS.indexOf(libro.getEstado()))
						.thenComparing(LibroController::dentroDelEstado))
				.toList();
	}

	// Dentro de cada estado (los dos libros tienen el mismo estado):
	// LEYENDO, id de menor a mayor; LEIDO, fecha fin más reciente primero y sin fecha al final;
	// QUIERO_LEER, el último añadido (id más alto) primero
	private static int dentroDelEstado(Libro a, Libro b) {
		return switch (a.getEstado()) {
			case LEYENDO -> a.getId().compareTo(b.getId());
			case LEIDO -> Comparator.nullsLast(Comparator.<LocalDate>reverseOrder())
					.compare(a.getFechaFin(), b.getFechaFin());
			case QUIERO_LEER -> b.getId().compareTo(a.getId());
		};
	}

	// Libro no válido → 400 con { "mensaje": "..." } del campo que falla
	@ExceptionHandler(MethodArgumentNotValidException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public Map<String, String> libroNoValido(MethodArgumentNotValidException ex) {
		FieldError error = ex.getBindingResult().getFieldErrors().stream()
				.min(Comparator.comparingInt(e -> ORDEN_CAMPOS.indexOf(e.getField())))
				.orElseThrow();
		return Map.of("mensaje", error.getDefaultMessage());
	}

	// Mensaje para cada campo que Jackson puede no saber leer
	private static final Map<String, String> MENSAJES_LECTURA = Map.of(
			"estado", "El estado tiene que ser LEIDO, LEYENDO o QUIERO_LEER",
			"nota", "La nota tiene que ser un número entero del 1 al 5");

	// Jackson no puede leer un campo (estado FOO, nota 3.5) → 400 con { "mensaje": "..." } de ese campo.
	// Pasa antes de @Valid, así que este error gana aunque haya otros campos mal (por ejemplo, sin título)
	@ExceptionHandler(HttpMessageNotReadableException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public Map<String, String> jsonNoLegible(HttpMessageNotReadableException ex) {
		String mensaje = null;
		if (ex.getCause() instanceof JacksonException jacksonEx && !jacksonEx.getPath().isEmpty()) {
			mensaje = MENSAJES_LECTURA.get(jacksonEx.getPath().getFirst().getPropertyName());
		}
		if (mensaje == null) {
			// Otro campo o JSON mal formado: lo vuelvo a lanzar para que Spring responda como siempre
			throw ex;
		}
		return Map.of("mensaje", mensaje);
	}
}
