package com.cibertec.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cibertec.model.Funcion;

public interface FuncionRepository extends JpaRepository<Funcion, Integer> {

	List<Funcion> findByIdSala(int idSala);

	List<Funcion> findByIdPeli(int idPeli);

	List<Funcion> findByFechaHoraBetween(LocalDateTime desde, LocalDateTime hasta);

	List<Funcion> findByIdSalaAndFechaHoraBetween(int idSala, LocalDateTime desde, LocalDateTime hasta);

	boolean existsByIdPeliAndIdSalaAndFechaHora(Integer idPeli, Integer idSala, LocalDateTime fechaHora);

}