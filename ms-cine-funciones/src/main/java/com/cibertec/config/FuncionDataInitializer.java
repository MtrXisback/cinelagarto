package com.cibertec.config;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import com.cibertec.dto.PeliculaDTO;
import com.cibertec.model.Funcion;
import com.cibertec.repository.FuncionRepository;

import lombok.Data;

@Component
public class FuncionDataInitializer implements ApplicationRunner {

	private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");
	private static final String ESTADO_ACTIVA = "ACTIVA";
	private static final int FUNCIONES_POR_PELICULA_SEDE = 5;

	private static final LocalTime[] HORARIOS = {
			LocalTime.of(14, 0),
			LocalTime.of(16, 30),
			LocalTime.of(19, 0),
			LocalTime.of(21, 30),
			LocalTime.of(23, 0)
	};

	private final FuncionRepository funcionRepository;
	private final RestTemplate restTemplate;

	@Value("${seed.pelicula-service-url:http://localhost:8081}")
	private String peliculaServiceUrl;

	@Value("${seed.infra-service-url:http://localhost:8082}")
	private String infraServiceUrl;

	@Value("${seed.funciones.reset-on-startup:true}")
	private boolean resetOnStartup;

	public FuncionDataInitializer(FuncionRepository funcionRepository) {
		this.funcionRepository = funcionRepository;
		this.restTemplate = new RestTemplate();
	}

	@Override
	public void run(ApplicationArguments args) {
		if (resetOnStartup && funcionRepository.count() > 0) {
			funcionRepository.deleteAll();
			System.out.println("Funciones: catálogo anterior eliminado.");
		}

		if (funcionRepository.count() > 0) {
			return;
		}

		List<PeliculaDTO> peliculas = esperarPeliculas();
		List<SalaRef> salas = esperarSalas();

		if (peliculas.isEmpty() || salas.isEmpty()) {
			System.out.println("Funciones: no se pudo cargar catálogo o salas. Reintenta al reiniciar ms-cine-funciones.");
			return;
		}

		Map<Integer, List<SalaRef>> salasPorCine = salas.stream()
				.filter(s -> s.getIdCine() != null)
				.collect(Collectors.groupingBy(SalaRef::getIdCine));

		int creadas = 0;
		LocalDate hoy = LocalDate.now(ZONA_LIMA);

		for (PeliculaDTO pelicula : peliculas) {
			for (Map.Entry<Integer, List<SalaRef>> entrada : salasPorCine.entrySet()) {
				List<SalaRef> salasCine = entrada.getValue().stream()
						.sorted(Comparator.comparing(SalaRef::getNumSala))
						.toList();

				for (int indice = 0; indice < FUNCIONES_POR_PELICULA_SEDE; indice++) {
					SalaRef sala = salasCine.get(indice % salasCine.size());
					LocalDate fecha = hoy.plusDays(indice);
					LocalDateTime fechaHora = LocalDateTime.of(fecha, HORARIOS[indice]);

					if (funcionRepository.existsByIdPeliAndIdSalaAndFechaHora(
							pelicula.getIdPeli(), sala.getIdSala(), fechaHora)) {
						continue;
					}

					Funcion funcion = new Funcion();
					funcion.setIdPeli(pelicula.getIdPeli());
					funcion.setIdSala(sala.getIdSala());
					funcion.setFechaHora(fechaHora);
					funcion.setPrecio(precioPara(sala.getTipoPantalla()));
					funcion.setEstado(ESTADO_ACTIVA);
					funcionRepository.save(funcion);
					creadas++;
				}
			}
		}

		System.out.println("Funciones Cine Lagarto: " + funcionRepository.count()
				+ " programadas (" + peliculas.size() + " películas × "
				+ salasPorCine.size() + " sedes × " + FUNCIONES_POR_PELICULA_SEDE
				+ " horarios, +" + creadas + ").");
	}

	private BigDecimal precioPara(String tipoPantalla) {
		if (tipoPantalla == null) {
			return new BigDecimal("28.00");
		}
		return switch (tipoPantalla) {
			case "IMAX" -> new BigDecimal("38.00");
			case "3D" -> new BigDecimal("32.00");
			case "VIP" -> new BigDecimal("45.00");
			case "2D Premium" -> new BigDecimal("30.00");
			default -> new BigDecimal("26.00");
		};
	}

	private List<PeliculaDTO> esperarPeliculas() {
		for (int intento = 0; intento < 8; intento++) {
			try {
				ResponseEntity<List<PeliculaDTO>> response = restTemplate.exchange(
						peliculaServiceUrl + "/cine/peliculas",
						HttpMethod.GET,
						null,
						new ParameterizedTypeReference<List<PeliculaDTO>>() {
						});
				if (response.getBody() != null && !response.getBody().isEmpty()) {
					return response.getBody();
				}
			} catch (Exception ex) {
				dormir(2500);
			}
		}
		return List.of();
	}

	private List<SalaRef> esperarSalas() {
		for (int intento = 0; intento < 8; intento++) {
			try {
				ResponseEntity<List<SalaResponse>> response = restTemplate.exchange(
						infraServiceUrl + "/cine/salas",
						HttpMethod.GET,
						null,
						new ParameterizedTypeReference<List<SalaResponse>>() {
						});
				if (response.getBody() != null && !response.getBody().isEmpty()) {
					return response.getBody().stream()
							.map(SalaRef::from)
							.filter(s -> s.getIdSala() != null)
							.toList();
				}
			} catch (Exception ex) {
				dormir(2500);
			}
		}
		return List.of();
	}

	@Data
	private static class SalaResponse {
		private Integer idSala;
		private String numSala;
		private String tipoPantalla;
		private CineResponse cine;
	}

	@Data
	private static class CineResponse {
		private Integer idCine;
	}

	@Data
	private static class SalaRef {
		private Integer idSala;
		private String numSala;
		private String tipoPantalla;
		private Integer idCine;

		static SalaRef from(SalaResponse response) {
			SalaRef ref = new SalaRef();
			ref.setIdSala(response.getIdSala());
			ref.setNumSala(response.getNumSala());
			ref.setTipoPantalla(response.getTipoPantalla());
			if (response.getCine() != null) {
				ref.setIdCine(response.getCine().getIdCine());
			}
			return ref;
		}
	}

	private void dormir(long millis) {
		try {
			Thread.sleep(millis);
		} catch (InterruptedException ex) {
			Thread.currentThread().interrupt();
		}
	}

}