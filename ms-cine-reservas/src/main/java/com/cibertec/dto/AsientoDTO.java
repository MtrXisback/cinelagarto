package com.cibertec.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class AsientoDTO {

	private Integer idAsiento;
	private String fila;
	private Integer numero;
	private String tipoAsiento;
	private SalaRef sala;

	@Data
	@JsonIgnoreProperties(ignoreUnknown = true)
	public static class SalaRef {
		private Integer idSala;
	}

	public Integer getIdSala() {
		return sala != null ? sala.getIdSala() : null;
	}

}