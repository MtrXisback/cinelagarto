package com.cibertec.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cibertec.model.Pelicula;

public interface PeliculaRepository extends JpaRepository<Pelicula, Integer> {

	boolean existsByNombrePeli(String nombrePeli);

	long countByDestacadaTrue();

	List<Pelicula> findByDestacadaTrueOrderByOrdenDestacadoAsc();

}
