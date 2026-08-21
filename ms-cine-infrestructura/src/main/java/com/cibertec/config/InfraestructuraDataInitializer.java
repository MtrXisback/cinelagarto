package com.cibertec.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import com.cibertec.model.Asiento;
import com.cibertec.model.Cine;
import com.cibertec.model.Sala;
import com.cibertec.repository.AsientoRepository;
import com.cibertec.repository.CineRepository;
import com.cibertec.repository.SalaRepository;

@Component
public class InfraestructuraDataInitializer implements ApplicationRunner {

	private final CineRepository cineRepository;
	private final SalaRepository salaRepository;
	private final AsientoRepository asientoRepository;

	public InfraestructuraDataInitializer(CineRepository cineRepository, SalaRepository salaRepository,
			AsientoRepository asientoRepository) {
		this.cineRepository = cineRepository;
		this.salaRepository = salaRepository;
		this.asientoRepository = asientoRepository;
	}

	@Override
	public void run(ApplicationArguments args) {
		long cinesAntes = cineRepository.count();
		long salasAntes = salaRepository.count();
		long asientosAntes = asientoRepository.count();

		for (CineSeed cineSeed : LOCALES) {
			Cine cine = obtenerOCrearCine(cineSeed);

			for (SalaSeed salaSeed : cineSeed.salas()) {
				Sala sala = obtenerOCrearSala(cine, salaSeed);
				generarAsientosSiFaltan(sala, salaSeed);
			}
		}

		if (cineRepository.count() > cinesAntes
				|| salaRepository.count() > salasAntes
				|| asientoRepository.count() > asientosAntes) {
			System.out.println("Infraestructura Cine Lagarto: "
					+ cineRepository.count() + " locales, "
					+ salaRepository.count() + " salas, "
					+ asientoRepository.count() + " asientos.");
		}
	}

	private Cine obtenerOCrearCine(CineSeed seed) {
		return cineRepository.findAll().stream()
				.filter(c -> seed.nombre().equalsIgnoreCase(c.getNombreCine()))
				.findFirst()
				.orElseGet(() -> {
					Cine cine = new Cine();
					cine.setNombreCine(seed.nombre());
					cine.setDireccion(seed.direccion());
					cine.setCiudad(seed.ciudad());
					return cineRepository.save(cine);
				});
	}

	private Sala obtenerOCrearSala(Cine cine, SalaSeed seed) {
		return salaRepository.findByCineIdCine(cine.getIdCine()).stream()
				.filter(s -> seed.numSala().equals(s.getNumSala()))
				.findFirst()
				.orElseGet(() -> {
					Sala sala = new Sala();
					sala.setNumSala(seed.numSala());
					sala.setCapacidad(seed.capacidadObjetivo());
					sala.setTipoPantalla(seed.tipoPantalla());
					sala.setCine(cine);
					return salaRepository.save(sala);
				});
	}

	private int generarAsientosSiFaltan(Sala sala, SalaSeed seed) {
		if (asientoRepository.countBySalaIdSala(sala.getIdSala()) > 0) {
			return 0;
		}

		int creados = 0;
		for (int fila = 0; fila < seed.filas(); fila++) {
			char letraFila = (char) ('A' + fila);
			int asientosFila = seed.asientosPorFila(fila);
			boolean esVip = seed.filasVip() > 0 && fila >= seed.filas() - seed.filasVip();

			for (int numero = 1; numero <= asientosFila; numero++) {
				Asiento asiento = new Asiento();
				asiento.setFila(String.valueOf(letraFila));
				asiento.setNumero(numero);
				asiento.setTipoAsiento(esVip ? "VIP" : "Normal");
				asiento.setSala(sala);
				asientoRepository.save(asiento);
				creados++;
			}
		}

		sala.setCapacidad(creados);
		salaRepository.save(sala);
		return creados;
	}

	private record CineSeed(String nombre, String direccion, String ciudad, SalaSeed[] salas) {
	}

	private record SalaSeed(String numSala, String tipoPantalla, int filas, int asientosBase, int filasVip,
			int variacionLaterales) {

		int capacidadObjetivo() {
			int total = 0;
			for (int i = 0; i < filas(); i++) {
				total += asientosPorFila(i);
			}
			return total;
		}

		int asientosPorFila(int indiceFila) {
			int base = asientosBase;
			if (variacionLaterales > 0) {
				int centro = filas() / 2;
				int distancia = Math.abs(indiceFila - centro);
				base = Math.max(6, asientosBase - distancia / variacionLaterales);
			}
			return base;
		}
	}

	private static final SalaSeed[] SALAS_POR_LOCAL = {
			new SalaSeed("Sala 1", "IMAX", 12, 15, 0, 0),
			new SalaSeed("Sala 2", "2D Premium", 10, 12, 2, 2),
			new SalaSeed("Sala 3", "2D", 10, 10, 0, 2),
			new SalaSeed("Sala 4", "3D", 9, 10, 0, 2),
			new SalaSeed("Sala 5", "2D", 9, 9, 0, 2),
			new SalaSeed("Sala 6", "VIP", 6, 8, 6, 0),
			new SalaSeed("Sala 7", "2D", 8, 9, 0, 2),
			new SalaSeed("Sala 8", "2D Familiar", 10, 11, 0, 2)
	};

	private static final CineSeed[] LOCALES = {
			new CineSeed(
					"Cine Lagarto San Isidro",
					"Av. Javier Prado Este 4200, San Isidro",
					"Lima",
					SALAS_POR_LOCAL),
			new CineSeed(
					"Cine Lagarto Miraflores",
					"Av. Larco 345, Miraflores",
					"Lima",
					SALAS_POR_LOCAL),
			new CineSeed(
					"Cine Lagarto Surco",
					"Av. Primavera 2400, Santiago de Surco",
					"Lima",
					SALAS_POR_LOCAL)
	};

}