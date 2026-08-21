package com.cibertec.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;

@Data
public class CompraValidacionDTO {

	private String idCompra;
	private String resultado;
	private boolean admisible;
	private String mensaje;
	private String nombreCliente;
	private String emailCliente;
	private Integer cantidadEntradas;
	private BigDecimal precioTotalCompra;
	private Integer idFuncion;
	private String nombrePelicula;
	private LocalDateTime fechaHoraFuncion;
	private LocalDateTime fechaReserva;
	private LocalDateTime fechaValidacion;
	private List<EntradaValidacionDTO> entradas;

}