package com.cibertec.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.cibertec.dto.FuncionDTO;

@FeignClient(name = "ms-cine-funciones", path = "/cine/funciones")
public interface FuncionClient {

	@GetMapping("/{id}")
	FuncionDTO buscarFuncionPorId(@PathVariable("id") int id);

}