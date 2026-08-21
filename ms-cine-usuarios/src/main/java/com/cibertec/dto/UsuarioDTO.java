package com.cibertec.dto;

import lombok.Data;

@Data
public class UsuarioDTO {

	private Integer idUsuario;
	private String nombre;
	private String email;
	private String rol;

}