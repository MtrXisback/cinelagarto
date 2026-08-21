package com.cibertec.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@DynamicUpdate
@Data
@Table(name = "reserva")
@AllArgsConstructor
@NoArgsConstructor
public class Reserva {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer idReserva;

	private Integer idFuncion;
	private Integer idAsiento;
	private String nombreCliente;
	private String emailCliente;
	private String documentoCliente;
	private LocalDateTime fechaReserva;
	private BigDecimal precioTotal;
	private String estado;
	private String idCompra;
	private LocalDateTime fechaValidacion;
	private LocalDateTime fechaExpiracion;
	private LocalDateTime fechaPago;
	private String metodoPago;

}