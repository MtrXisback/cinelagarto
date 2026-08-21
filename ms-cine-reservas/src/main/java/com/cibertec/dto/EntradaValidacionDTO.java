package com.cibertec.dto;

import lombok.Data;

@Data
public class EntradaValidacionDTO {

	private Integer idReserva;
	private Integer idAsiento;
	private String fila;
	private Integer numero;
	private String estado;

}