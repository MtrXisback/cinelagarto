package com.cibertec.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.cibertec.dto.AsientoDTO;

@FeignClient(name = "ms-cine-infrestructura", path = "/cine/asientos")
public interface AsientoClient {

	@GetMapping("/{id}")
	AsientoDTO buscarAsientoPorId(@PathVariable("id") int id);

}