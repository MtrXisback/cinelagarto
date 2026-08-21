package com.cibertec.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.hibernate.annotations.DynamicUpdate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@DynamicUpdate
@Data
@Table(name = "funcion")
@AllArgsConstructor
@NoArgsConstructor
public class Funcion {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Integer idFuncion;

	private Integer idPeli;
	private Integer idSala;
	private LocalDateTime fechaHora;
	private BigDecimal precio;
	private String estado;

}