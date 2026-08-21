package com.cibertec.job;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.cibertec.service.ReservaService;

@Component
public class ReservaExpiracionJob {

	@Autowired
	private ReservaService reservaService;

	@Scheduled(fixedRate = 30_000)
	public void expirarApartadosVencidos() {
		reservaService.expirarApartadosVencidos();
	}

}