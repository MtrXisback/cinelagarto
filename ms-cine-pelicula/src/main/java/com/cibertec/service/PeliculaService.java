package com.cibertec.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cibertec.model.Pelicula;
import com.cibertec.repository.PeliculaRepository;

@Service
public class PeliculaService {

	private static final int MAX_DESTACADAS = 10;

	@Autowired
	private PeliculaRepository repo;

	public List<Pelicula> lstPeliculas() {
		return repo.findAll();
	}

	public List<Pelicula> listarDestacadas() {
		return repo.findByDestacadaTrueOrderByOrdenDestacadoAsc();
	}

	public Optional<Pelicula> buscarPeliPorId(int id) {
		return repo.findById(id);
	}

	public Pelicula registrar(Pelicula peli) {
		if (peli.getDestacada() == null) {
			peli.setDestacada(false);
		}
		return repo.save(peli);
	}

	public Pelicula actualizar(Pelicula peli) {
		if (peli.getDestacada() == null) {
			peli.setDestacada(false);
		}
		return repo.save(peli);
	}

	public void eliminar(int id) {
		repo.deleteById(id);
	}

	@Transactional
	public List<Pelicula> actualizarDestacadas(List<Integer> ids) {
		if (ids == null) {
			ids = List.of();
		}
		if (ids.size() > MAX_DESTACADAS) {
			throw new RuntimeException("Solo puedes seleccionar hasta " + MAX_DESTACADAS + " películas destacadas");
		}

		repo.findAll().forEach(peli -> {
			peli.setDestacada(false);
			peli.setOrdenDestacado(null);
		});

		int orden = 1;
		for (Integer id : ids) {
			Pelicula peli = repo.findById(id)
					.orElseThrow(() -> new RuntimeException("No se encontró la película con ID: " + id));
			peli.setDestacada(true);
			peli.setOrdenDestacado(orden++);
		}

		return listarDestacadas();
	}

	public void asegurarDestacadasPorDefecto() {
		if (repo.countByDestacadaTrue() > 0) {
			return;
		}

		List<Pelicula> candidatas = new ArrayList<>(repo.findAll());
		candidatas.sort(Comparator
				.comparingDouble((Pelicula p) -> parseCalificacion(p.getCalificacion())).reversed()
				.thenComparing(Pelicula::getNombrePeli, String.CASE_INSENSITIVE_ORDER));

		int limite = Math.min(MAX_DESTACADAS, candidatas.size());
		for (int i = 0; i < limite; i++) {
			Pelicula peli = candidatas.get(i);
			peli.setDestacada(true);
			peli.setOrdenDestacado(i + 1);
			repo.save(peli);
		}
	}

	private double parseCalificacion(String calificacion) {
		if (calificacion == null || calificacion.isBlank()) {
			return 0;
		}
		try {
			return Double.parseDouble(calificacion.replace(',', '.'));
		} catch (NumberFormatException ex) {
			return 0;
		}
	}

}