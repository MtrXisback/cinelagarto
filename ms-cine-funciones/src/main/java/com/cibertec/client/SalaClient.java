package com.cibertec.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.cibertec.dto.SalaDTO;

@FeignClient(name = "ms-cine-infrestructura", path = "/cine/salas")
public interface SalaClient {

	@GetMapping("/{id}")
	SalaDTO buscarSalaPorId(@PathVariable("id") int id);

}