package com.cibertec.dto;

import java.util.List;

import lombok.Data;

@Data
public class ReservaLoteDTO {

	private Integer idFuncion;
	private List<Integer> idAsientos;
	private String nombreCliente;
	private String emailCliente;
	private String documentoCliente;

}