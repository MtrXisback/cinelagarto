package com.cibertec.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ReservaDTO {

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