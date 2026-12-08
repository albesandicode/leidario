package com.example.leidario.libro;

// Se lanza cuando no hay ningún libro con el id pedido; el controlador la convierte en un 404
public class LibroNoEncontradoException extends RuntimeException {

	public LibroNoEncontradoException(Long id) {
		super("No existe ningún libro con id " + id);
	}
}
