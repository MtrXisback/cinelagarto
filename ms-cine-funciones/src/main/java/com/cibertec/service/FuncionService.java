package com.cibertec.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.cibertec.client.PeliculaClient;
import com.cibertec.client.SalaClient;
import com.cibertec.dto.FuncionDTO;
import com.cibertec.model.Funcion;
import com.cibertec.repository.FuncionRepository;

@Service
public class FuncionService {

	private static final String ESTADO_ACTIVA = "ACTIVA";

	@Autowired
	private FuncionRepository repo;

	@Autowired
	private PeliculaClient peliculaClient;

	@Autowired
	private SalaClient salaClient;

	public List<FuncionDTO> listar() {
		return repo.findAll().stream().map(this::toDTO).toList();
	}

	public Optional<FuncionDTO> buscarPorId(int id) {
		return repo.findById(id).map(this::toDTO);
	}

	public FuncionDTO registrar(FuncionDTO dto) {
		validarReferencias(dto.getIdPeli(), dto.getIdSala());

		Funcion funcion = new Funcion();
		funcion.setIdPeli(dto.getIdPeli());
		funcion.setIdSala(dto.getIdSala());
		funcion.setFechaHora(dto.getFechaHora());
		funcion.setPrecio(dto.getPrecio());
		funcion.setEstado(dto.getEstado() != null ? dto.getEstado() : ESTADO_ACTIVA);

		return toDTO(repo.save(funcion));
	}

	public FuncionDTO actualizar(FuncionDTO dto) {
		return repo.findById(dto.getIdFuncion())
				.map(funcionExistente -> {
					if (dto.getIdPeli() != null) {
						peliculaClient.buscarPeliPorId(dto.getIdPeli());
						funcionExistente.setIdPeli(dto.getIdPeli());
					}
					if (dto.getIdSala() != null) {
						salaClient.buscarSalaPorId(dto.getIdSala());
						funcionExistente.setIdSala(dto.getIdSala());
					}
					if (dto.getFechaHora() != null) {
						funcionExistente.setFechaHora(dto.getFechaHora());
					}
					if (dto.getPrecio() != null) {
						funcionExistente.setPrecio(dto.getPrecio());
					}
					if (dto.getEstado() != null) {
						funcionExistente.setEstado(dto.getEstado());
					}
					return toDTO(repo.save(funcionExistente));
				})
				.orElseThrow(() -> new RuntimeException("No se encontró la función con ID: " + dto.getIdFuncion()));
	}

	public void eliminar(int id) {
		repo.deleteById(id);
	}

	public List<FuncionDTO> listarPorSala(int idSala) {
		return repo.findByIdSala(idSala).stream().map(this::toDTO).toList();
	}

	public List<FuncionDTO> listarPorPelicula(int idPeli) {
		return repo.findByIdPeli(idPeli).stream().map(this::toDTO).toList();
	}

	public List<FuncionDTO> listarPorRangoFecha(LocalDateTime desde, LocalDateTime hasta) {
		return repo.findByFechaHoraBetween(desde, hasta).stream().map(this::toDTO).toList();
	}

	public List<FuncionDTO> listarPorSalaYRangoFecha(int idSala, LocalDateTime desde, LocalDateTime hasta) {
		return repo.findByIdSalaAndFechaHoraBetween(idSala, desde, hasta).stream().map(this::toDTO).toList();
	}

	private void validarReferencias(Integer idPeli, Integer idSala) {
		if (idPeli == null || idSala == null) {
			throw new RuntimeException("La película y la sala son obligatorias");
		}
		peliculaClient.buscarPeliPorId(idPeli);
		salaClient.buscarSalaPorId(idSala);
	}

	private FuncionDTO toDTO(Funcion funcion) {
		FuncionDTO dto = new FuncionDTO();
		dto.setIdFuncion(funcion.getIdFuncion());
		dto.setIdPeli(funcion.getIdPeli());
		dto.setIdSala(funcion.getIdSala());
		dto.setFechaHora(funcion.getFechaHora());
		dto.setPrecio(funcion.getPrecio());
		dto.setEstado(funcion.getEstado());
		return dto;
	}

}