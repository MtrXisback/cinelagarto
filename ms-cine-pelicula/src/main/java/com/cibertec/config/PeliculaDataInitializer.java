package com.cibertec.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import com.cibertec.model.Pelicula;
import com.cibertec.repository.PeliculaRepository;

@Component
public class PeliculaDataInitializer implements ApplicationRunner {

	private static final String EASTER_EGG = "La Chocolatada: El Documental";

	private final PeliculaRepository peliculaRepository;

	public PeliculaDataInitializer(PeliculaRepository peliculaRepository) {
		this.peliculaRepository = peliculaRepository;
	}

	@Override
	public void run(ApplicationArguments args) {
		int agregadas = 0;

		for (PeliculaSeed seed : CARTELERA) {
			if (crearSiNoExiste(seed)) {
				agregadas++;
			}
		}

		if (crearSiNoExiste(new PeliculaSeed(EASTER_EGG, "Documental", "+14", "9.9", "2021",
				"assets/posters/poster-chocolatada.svg"))) {
			agregadas++;
		}

		if (agregadas > 0) {
			System.out.println("Cartelera actualizada: " + agregadas + " película(s) nueva(s). Total: "
					+ peliculaRepository.count());
		}

		asegurarDestacadas();
	}

	private void asegurarDestacadas() {
		if (peliculaRepository.countByDestacadaTrue() > 0) {
			return;
		}

		var candidatas = peliculaRepository.findAll().stream()
				.sorted((a, b) -> Double.compare(nota(b.getCalificacion()), nota(a.getCalificacion())))
				.limit(10)
				.toList();

		int orden = 1;
		for (Pelicula pelicula : candidatas) {
			pelicula.setDestacada(true);
			pelicula.setOrdenDestacado(orden++);
			peliculaRepository.save(pelicula);
		}

		if (!candidatas.isEmpty()) {
			System.out.println("Carrusel destacado inicializado con " + candidatas.size() + " película(s).");
		}
	}

	private double nota(String calificacion) {
		if (calificacion == null || calificacion.isBlank()) {
			return 0;
		}
		try {
			return Double.parseDouble(calificacion.replace(',', '.'));
		} catch (NumberFormatException ex) {
			return 0;
		}
	}

	private boolean crearSiNoExiste(PeliculaSeed seed) {
		if (peliculaRepository.existsByNombrePeli(seed.nombre())) {
			return false;
		}
		crear(seed);
		return true;
	}

	private void crear(PeliculaSeed seed) {
		Pelicula pelicula = new Pelicula();
		pelicula.setNombrePeli(seed.nombre());
		pelicula.setCategoria(seed.categoria());
		pelicula.setClasificacion(seed.clasificacion());
		pelicula.setCalificacion(seed.calificacion());
		pelicula.setAnio(seed.anio());
		pelicula.setUrlImagen(seed.urlImagen());
		peliculaRepository.save(pelicula);
	}

	private record PeliculaSeed(String nombre, String categoria, String clasificacion, String calificacion, String anio,
			String urlImagen) {
	}

	private static final PeliculaSeed[] CARTELERA = {
			new PeliculaSeed("Avatar: Fuego y Ceniza", "Ciencia ficción", "+14", "8.2", "2025",
					"https://images.unsplash.com/photo-1534809027769-b8d99bcad309?w=500&h=750&fit=crop"),
			new PeliculaSeed("Superman", "Acción", "+14", "8.5", "2025",
					"https://images.unsplash.com/photo-1509347528160-9a9e42c4ff7e?w=500&h=750&fit=crop"),
			new PeliculaSeed("Cómo entrenar a tu dragón", "Animación", "ATP", "9.0", "2025",
					"https://images.unsplash.com/photo-1574267432644-f6103c4d6b0c?w=500&h=750&fit=crop"),
			new PeliculaSeed("Lilo & Stitch", "Familia", "ATP", "8.7", "2025",
					"https://images.unsplash.com/photo-1594909127802-ff08b022b1d6?w=500&h=750&fit=crop"),
			new PeliculaSeed("Thunderbolts*", "Acción", "+14", "8.1", "2025",
					"https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&h=750&fit=crop"),
			new PeliculaSeed("El señor de los anillos: La comunidad del anillo", "Fantasía", "+14", "9.4", "2001",
					"assets/posters/poster-1.svg"),
			new PeliculaSeed("Dune: Parte Dos", "Ciencia ficción", "+14", "8.8", "2024",
					"https://images.unsplash.com/photo-1614728269512-62c2561146a0?w=500&h=750&fit=crop"),
			new PeliculaSeed("Oppenheimer", "Drama", "+14", "8.9", "2023",
					"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&h=750&fit=crop"),
			new PeliculaSeed("Poor Things", "Drama", "+18", "8.4", "2023",
					"https://images.unsplash.com/photo-1515886657613-9f3525f0c78f?w=500&h=750&fit=crop"),
			new PeliculaSeed("Anatomía de una caída", "Drama", "+14", "8.6", "2023",
					"https://images.unsplash.com/photo-1485846234325-6264f3c8b0c0?w=500&h=750&fit=crop"),
			new PeliculaSeed("La zona de interés", "Drama", "+14", "8.5", "2023",
					"https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&h=750&fit=crop"),
			new PeliculaSeed("Past Lives", "Romance", "+14", "8.7", "2023",
					"https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=500&h=750&fit=crop"),
			new PeliculaSeed("Perfect Days", "Drama", "+14", "8.3", "2023",
					"https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=500&h=750&fit=crop"),
			new PeliculaSeed("Todo a la vez en todas partes", "Comedia", "+14", "8.9", "2022",
					"https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&h=750&fit=crop"),
			new PeliculaSeed("Drive My Car", "Drama", "+14", "8.8", "2021",
					"https://images.unsplash.com/photo-1518676590439-7fbd73676482?w=500&h=750&fit=crop"),
			new PeliculaSeed("Parásitos", "Drama", "+14", "9.1", "2019",
					"https://images.unsplash.com/photo-1485846234325-6264f3c8b0c0?w=500&h=750&fit=crop&q=80"),
			new PeliculaSeed("El faro", "Drama", "+18", "8.5", "2019",
					"https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=500&h=750&fit=crop"),
			new PeliculaSeed("Retrato de una mujer en llamas", "Romance", "+14", "8.9", "2019",
					"https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?w=500&h=750&fit=crop"),
			new PeliculaSeed("La doncella", "Drama", "+18", "8.7", "2016",
					"https://images.unsplash.com/photo-1524712245356-4bbab2202dbb?w=500&h=750&fit=crop"),
			new PeliculaSeed("Moonlight", "Drama", "+14", "8.8", "2016",
					"https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&h=750&fit=crop&q=80"),
			new PeliculaSeed("Whiplash", "Drama", "+14", "9.0", "2014",
					"https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=500&h=750&fit=crop"),
			new PeliculaSeed("El gran hotel Budapest", "Comedia", "+14", "8.6", "2014",
					"https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=500&h=750&fit=crop"),
			new PeliculaSeed("Blade Runner 2049", "Ciencia ficción", "+14", "8.7", "2017",
					"https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=500&h=750&fit=crop"),
			new PeliculaSeed("Her", "Romance", "+14", "8.6", "2013",
					"https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&h=750&fit=crop"),
			new PeliculaSeed("El laberinto del fauno", "Fantasía", "+14", "8.8", "2006",
					"https://images.unsplash.com/photo-1518709268805-4e9042af2178?w=500&h=750&fit=crop"),
			new PeliculaSeed("Amélie", "Romance", "ATP", "8.9", "2001",
					"https://images.unsplash.com/photo-1503095396549-7595b784f92f?w=500&h=750&fit=crop"),
			new PeliculaSeed("In the Mood for Love", "Romance", "+14", "9.0", "2000",
					"https://images.unsplash.com/photo-1524712245356-4bbab2202dbb?w=500&h=750&fit=crop&q=80"),
			new PeliculaSeed("Oldboy", "Acción", "+18", "8.8", "2003",
					"https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&h=750&fit=crop&q=60"),
			new PeliculaSeed("Cinema Paradiso", "Drama", "ATP", "9.2", "1988",
					"https://images.unsplash.com/photo-1485846234325-6264f3c8b0c0?w=500&h=750&fit=crop&q=60"),
			new PeliculaSeed("Stalker", "Ciencia ficción", "+14", "9.1", "1979",
					"https://images.unsplash.com/photo-1419242902214-272b3f78692f?w=500&h=750&fit=crop"),
			new PeliculaSeed("Persona", "Drama", "+18", "9.0", "1966",
					"https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&h=750&fit=crop&q=80")
	};

}