package com.cibertec.dto;

import lombok.Data;

@Data
public class LoginResponseDTO {

	private String token;
	private String tipo = "Bearer";
	private Integer idUsuario;
	private String nombre;
	private String email;
	private String rol;

}