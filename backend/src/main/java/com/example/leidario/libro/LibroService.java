package com.example.leidario.libro;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

@Service
public class LibroService {

	private final LibroRepository libroRepository;

	public LibroService(LibroRepository libroRepository) {
		this.libroRepository = libroRepository;
	}

	public Libro guardar(Libro libro) {
		return libroRepository.save(libro);
	}

	public List<Libro> listar() {
		return libroRepository.findAll();
	}

	// Reemplaza todos los datos del libro (un campo que no llega queda en null).
	// Empty si no existe ningún libro con ese id
	public Optional<Libro> editar(Long id, Libro datos) {
		return libroRepository.findById(id).map(libro -> {
			libro.setTitulo(datos.getTitulo());
			libro.setAutor(datos.getAutor());
			libro.setEstado(datos.getEstado());
			libro.setFechaFin(datos.getFechaFin());
			libro.setNota(datos.getNota());
			libro.setComentario(datos.getComentario());
			libro.setIsbn(datos.getIsbn());
			return libroRepository.save(libro);
		});
	}

	// Borra el libro y lo devuelve tal como estaba.
	// Empty si no existe ningún libro con ese id
	public Optional<Libro> eliminar(Long id) {
		return libroRepository.findById(id).map(libro -> {
			libroRepository.delete(libro);
			return libro;
		});
	}
}
