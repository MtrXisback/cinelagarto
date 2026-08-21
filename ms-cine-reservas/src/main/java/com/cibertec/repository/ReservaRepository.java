package com.cibertec.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.cibertec.model.Reserva;

public interface ReservaRepository extends JpaRepository<Reserva, Integer> {

	List<Reserva> findByIdFuncion(int idFuncion);

	List<Reserva> findByIdAsiento(int idAsiento);

	List<Reserva> findByIdFuncionAndEstado(int idFuncion, String estado);

	List<Reserva> findByIdFuncionAndEstadoIn(int idFuncion, List<String> estados);

	Optional<Reserva> findByIdFuncionAndIdAsientoAndEstadoIn(int idFuncion, int idAsiento, List<String> estados);

	boolean existsByIdFuncionAndIdAsientoAndEstadoIn(int idFuncion, int idAsiento, List<String> estados);

	List<Reserva> findByIdCompra(String idCompra);

	List<Reserva> findByIdCompraAndEstado(String idCompra, String estado);

	List<Reserva> findByEstadoAndFechaExpiracionBefore(String estado, LocalDateTime fecha);

}