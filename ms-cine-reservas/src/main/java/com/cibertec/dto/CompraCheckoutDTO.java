package com.cibertec.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;

@Data
public class CompraCheckoutDTO {

	private String idCompra;
	private Integer idFuncion;
	private Integer idPeli;
	private String nombrePelicula;
	private LocalDateTime fechaHoraFuncion;
	private String nombreCliente;
	private String emailCliente;
	private int cantidadEntradas;
	private BigDecimal precioTotalCompra;
	private String estadoCompra;
	private LocalDateTime fechaReserva;
	private LocalDateTime fechaExpiracion;
	private long segundosRestantes;
	private boolean expirada;
	private boolean pagable;
	private List<EntradaValidacionDTO> entradas;

}