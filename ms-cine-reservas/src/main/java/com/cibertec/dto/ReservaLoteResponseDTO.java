package com.cibertec.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;

@Data
public class ReservaLoteResponseDTO {

	private String idCompra;
	private Integer idFuncion;
	private int cantidadEntradas;
	private BigDecimal precioTotalCompra;
	private String estadoCompra;
	private LocalDateTime fechaExpiracion;
	private long segundosRestantes;
	private List<ReservaDTO> reservas;

}