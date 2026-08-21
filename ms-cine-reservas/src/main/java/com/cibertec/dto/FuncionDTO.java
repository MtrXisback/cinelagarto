package com.cibertec.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class FuncionDTO {

	private Integer idFuncion;
	private Integer idPeli;
	private Integer idSala;
	private LocalDateTime fechaHora;
	private BigDecimal precio;
	private String estado;

}