package com.cibertec.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cibertec.model.Cine;

public interface CineRepository extends JpaRepository<Cine, Integer> {

	boolean existsByNombreCine(String nombreCine);

}
