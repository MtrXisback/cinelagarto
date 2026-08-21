package com.cibertec.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.cibertec.client.AsientoClient;
import com.cibertec.client.FuncionClient;
import com.cibertec.client.PeliculaClient;
import com.cibertec.dto.AsientoDTO;
import com.cibertec.dto.CompraCheckoutDTO;
import com.cibertec.dto.CompraValidacionDTO;
import com.cibertec.dto.EntradaValidacionDTO;
import com.cibertec.dto.FuncionDTO;
import com.cibertec.dto.PagoCompraDTO;
import com.cibertec.dto.PeliculaDTO;
import com.cibertec.dto.ReservaDTO;
import com.cibertec.dto.ReservaLoteDTO;
import com.cibertec.dto.ReservaLoteResponseDTO;
import com.cibertec.model.Reserva;
import com.cibertec.repository.ReservaRepository;

@Service
public class ReservaService {

	private static final String ESTADO_CONFIRMADA = "CONFIRMADA";
	private static final String ESTADO_PENDIENTE = "PENDIENTE";
	private static final String ESTADO_CANCELADA = "CANCELADA";
	private static final String ESTADO_VALIDADA = "VALIDADA";
	private static final String RESULTADO_ADMISIBLE = "ADMISIBLE";
	private static final String RESULTADO_ADMITIDA = "ADMITIDA";
	private static final String RESULTADO_YA_UTILIZADA = "YA_UTILIZADA";
	private static final String RESULTADO_CANCELADA = "CANCELADA";
	private static final String RESULTADO_NO_ENCONTRADA = "NO_ENCONTRADA";
	private static final String ESTADO_FUNCION_ACTIVA = "ACTIVA";
	private static final int MAX_ENTRADAS_POR_COMPRA = 8;
	private static final int MINUTOS_APARTADO = 10;
	private static final Set<String> METODOS_PAGO = Set.of("TARJETA", "YAPE");

	@Autowired
	private ReservaRepository repo;

	@Autowired
	private FuncionClient funcionClient;

	@Autowired
	private AsientoClient asientoClient;

	@Autowired
	private PeliculaClient peliculaClient;

	public List<ReservaDTO> listar() {
		return repo.findAll().stream().map(this::toDTO).toList();
	}

	public Optional<ReservaDTO> buscarPorId(int id) {
		return repo.findById(id).map(this::toDTO);
	}

	public ReservaDTO registrar(ReservaDTO dto) {
		validarDatosObligatorios(dto);

		FuncionDTO funcion = funcionClient.buscarFuncionPorId(dto.getIdFuncion());
		AsientoDTO asiento = asientoClient.buscarAsientoPorId(dto.getIdAsiento());

		validarFuncionActiva(funcion);
		validarAsientoPerteneceASala(funcion, asiento);
		validarAsientoDisponible(dto.getIdFuncion(), dto.getIdAsiento());

		Reserva reserva = new Reserva();
		reserva.setIdFuncion(dto.getIdFuncion());
		reserva.setIdAsiento(dto.getIdAsiento());
		reserva.setNombreCliente(dto.getNombreCliente());
		reserva.setEmailCliente(dto.getEmailCliente());
		reserva.setDocumentoCliente(dto.getDocumentoCliente());
		reserva.setFechaReserva(LocalDateTime.now());
		reserva.setPrecioTotal(dto.getPrecioTotal() != null ? dto.getPrecioTotal() : funcion.getPrecio());
		reserva.setEstado(dto.getEstado() != null ? dto.getEstado() : ESTADO_CONFIRMADA);
		reserva.setIdCompra(dto.getIdCompra());

		return toDTO(repo.save(reserva));
	}

	@Transactional
	public ReservaLoteResponseDTO registrarLote(ReservaLoteDTO dto) {
		validarLote(dto);

		FuncionDTO funcion = funcionClient.buscarFuncionPorId(dto.getIdFuncion());
		validarFuncionActiva(funcion);

		String idCompra = UUID.randomUUID().toString();
		LocalDateTime ahora = LocalDateTime.now();
		LocalDateTime expiracion = ahora.plusMinutes(MINUTOS_APARTADO);
		BigDecimal precioUnitario = funcion.getPrecio();
		List<ReservaDTO> creadas = new ArrayList<>();

		for (Integer idAsiento : dto.getIdAsientos()) {
			AsientoDTO asiento = asientoClient.buscarAsientoPorId(idAsiento);
			validarAsientoPerteneceASala(funcion, asiento);
			validarAsientoDisponible(dto.getIdFuncion(), idAsiento);

			Reserva reserva = new Reserva();
			reserva.setIdFuncion(dto.getIdFuncion());
			reserva.setIdAsiento(idAsiento);
			reserva.setNombreCliente(dto.getNombreCliente());
			reserva.setEmailCliente(dto.getEmailCliente());
			reserva.setDocumentoCliente(dto.getDocumentoCliente());
			reserva.setFechaReserva(ahora);
			reserva.setFechaExpiracion(expiracion);
			reserva.setPrecioTotal(precioUnitario);
			reserva.setEstado(ESTADO_PENDIENTE);
			reserva.setIdCompra(idCompra);
			creadas.add(toDTO(repo.save(reserva)));
		}

		return construirRespuestaLote(idCompra, dto.getIdFuncion(), creadas, ESTADO_PENDIENTE, expiracion);
	}

	@Transactional
	public ReservaLoteResponseDTO cancelarLote(String idCompra) {
		if (idCompra == null || idCompra.isBlank()) {
			throw new RuntimeException("La compra es obligatoria");
		}

		expirarApartadoSiAplica(idCompra);
		List<Reserva> activas = repo.findByIdCompra(idCompra).stream()
				.filter(r -> ESTADO_CONFIRMADA.equals(r.getEstado()) || ESTADO_PENDIENTE.equals(r.getEstado()))
				.toList();
		if (activas.isEmpty()) {
			throw new RuntimeException("No hay reservas activas para esta compra");
		}

		List<ReservaDTO> canceladas = new ArrayList<>();
		for (Reserva reserva : activas) {
			reserva.setEstado(ESTADO_CANCELADA);
			canceladas.add(toDTO(repo.save(reserva)));
		}

		ReservaLoteResponseDTO response = new ReservaLoteResponseDTO();
		response.setIdCompra(idCompra);
		response.setIdFuncion(activas.get(0).getIdFuncion());
		response.setCantidadEntradas(canceladas.size());
		response.setPrecioTotalCompra(canceladas.stream()
				.map(ReservaDTO::getPrecioTotal)
				.reduce(BigDecimal.ZERO, BigDecimal::add));
		response.setReservas(canceladas);
		return response;
	}

	public ReservaDTO actualizar(ReservaDTO dto) {
		return repo.findById(dto.getIdReserva())
				.map(reservaExistente -> {
					if (dto.getNombreCliente() != null) {
						reservaExistente.setNombreCliente(dto.getNombreCliente());
					}
					if (dto.getEmailCliente() != null) {
						reservaExistente.setEmailCliente(dto.getEmailCliente());
					}
					if (dto.getDocumentoCliente() != null) {
						reservaExistente.setDocumentoCliente(dto.getDocumentoCliente());
					}
					if (dto.getPrecioTotal() != null) {
						reservaExistente.setPrecioTotal(dto.getPrecioTotal());
					}
					if (dto.getEstado() != null) {
						reservaExistente.setEstado(dto.getEstado());
					}
					return toDTO(repo.save(reservaExistente));
				})
				.orElseThrow(() -> new RuntimeException("No se encontró la reserva con ID: " + dto.getIdReserva()));
	}

	public ReservaDTO cancelar(int id) {
		ReservaDTO dto = new ReservaDTO();
		dto.setIdReserva(id);
		dto.setEstado(ESTADO_CANCELADA);
		return actualizar(dto);
	}

	public void eliminar(int id) {
		repo.deleteById(id);
	}

	public List<ReservaDTO> listarPorFuncion(int idFuncion) {
		return repo.findByIdFuncion(idFuncion).stream().map(this::toDTO).toList();
	}

	public List<ReservaDTO> listarPorAsiento(int idAsiento) {
		return repo.findByIdAsiento(idAsiento).stream().map(this::toDTO).toList();
	}

	public List<ReservaDTO> listarActivasPorFuncion(int idFuncion) {
		return repo.findByIdFuncionAndEstado(idFuncion, ESTADO_CONFIRMADA).stream().map(this::toDTO).toList();
	}

	public List<Integer> listarAsientosOcupados(int idFuncion) {
		return repo.findByIdFuncionAndEstadoIn(
				idFuncion,
				List.of(ESTADO_CONFIRMADA, ESTADO_PENDIENTE, ESTADO_VALIDADA))
				.stream()
				.map(Reserva::getIdAsiento)
				.toList();
	}

	public CompraCheckoutDTO obtenerCheckout(String idCompra) {
		validarIdCompra(idCompra);
		expirarApartadoSiAplica(idCompra);
		List<Reserva> reservas = repo.findByIdCompra(idCompra);
		if (reservas.isEmpty()) {
			throw new RuntimeException("No se encontró la compra indicada");
		}
		return construirCheckout(idCompra, reservas);
	}

	@Transactional
	public CompraCheckoutDTO pagarCompra(String idCompra, PagoCompraDTO pago) {
		validarIdCompra(idCompra);
		validarMetodoPago(pago);
		expirarApartadoSiAplica(idCompra);

		List<Reserva> pendientes = repo.findByIdCompraAndEstado(idCompra, ESTADO_PENDIENTE);
		if (pendientes.isEmpty()) {
			throw new RuntimeException("La compra no está pendiente de pago o ya expiró");
		}

		LocalDateTime ahora = LocalDateTime.now();
		for (Reserva reserva : pendientes) {
			if (reserva.getFechaExpiracion() != null && reserva.getFechaExpiracion().isBefore(ahora)) {
				throw new RuntimeException("El tiempo para pagar esta compra expiró");
			}
			reserva.setEstado(ESTADO_CONFIRMADA);
			reserva.setFechaPago(ahora);
			reserva.setMetodoPago(pago.getMetodoPago().trim().toUpperCase());
			repo.save(reserva);
		}

		return construirCheckout(idCompra, repo.findByIdCompra(idCompra));
	}

	public void expirarApartadosVencidos() {
		LocalDateTime ahora = LocalDateTime.now();
		List<Reserva> vencidas = repo.findByEstadoAndFechaExpiracionBefore(ESTADO_PENDIENTE, ahora);
		for (Reserva reserva : vencidas) {
			reserva.setEstado(ESTADO_CANCELADA);
			repo.save(reserva);
		}
	}

	public CompraValidacionDTO consultarCompra(String idCompra) {
		validarIdCompra(idCompra);
		expirarApartadoSiAplica(idCompra);
		List<Reserva> reservas = repo.findByIdCompra(idCompra);
		return construirValidacion(idCompra, reservas, null);
	}

	@Transactional
	public CompraValidacionDTO validarCompra(String idCompra) {
		validarIdCompra(idCompra);
		expirarApartadoSiAplica(idCompra);
		CompraValidacionDTO consulta = consultarCompra(idCompra);

		if (!consulta.isAdmisible()) {
			throw new RuntimeException(consulta.getMensaje());
		}

		LocalDateTime ahora = LocalDateTime.now();
		List<Reserva> confirmadas = repo.findByIdCompraAndEstado(idCompra, ESTADO_CONFIRMADA);
		for (Reserva reserva : confirmadas) {
			reserva.setEstado(ESTADO_VALIDADA);
			reserva.setFechaValidacion(ahora);
			repo.save(reserva);
		}

		CompraValidacionDTO admitida = construirValidacion(idCompra, repo.findByIdCompra(idCompra), RESULTADO_ADMITIDA);
		admitida.setAdmisible(false);
		admitida.setMensaje("Entrada admitida correctamente.");
		return admitida;
	}

	private void validarLote(ReservaLoteDTO dto) {
		if (dto.getIdFuncion() == null) {
			throw new RuntimeException("La función es obligatoria");
		}
		if (dto.getIdAsientos() == null || dto.getIdAsientos().isEmpty()) {
			throw new RuntimeException("Debes seleccionar al menos un asiento");
		}
		if (dto.getIdAsientos().size() > MAX_ENTRADAS_POR_COMPRA) {
			throw new RuntimeException("Máximo " + MAX_ENTRADAS_POR_COMPRA + " entradas por compra");
		}
		Set<Integer> unicos = new HashSet<>(dto.getIdAsientos());
		if (unicos.size() != dto.getIdAsientos().size()) {
			throw new RuntimeException("No puedes repetir el mismo asiento en la compra");
		}
		if (dto.getNombreCliente() == null || dto.getNombreCliente().isBlank()) {
			throw new RuntimeException("El nombre del cliente es obligatorio");
		}
	}

	private void validarDatosObligatorios(ReservaDTO dto) {
		if (dto.getIdFuncion() == null || dto.getIdAsiento() == null) {
			throw new RuntimeException("La función y el asiento son obligatorios");
		}
		if (dto.getNombreCliente() == null || dto.getNombreCliente().isBlank()) {
			throw new RuntimeException("El nombre del cliente es obligatorio");
		}
	}

	private void validarFuncionActiva(FuncionDTO funcion) {
		if (!ESTADO_FUNCION_ACTIVA.equals(funcion.getEstado())) {
			throw new RuntimeException("La función no está activa para reservas");
		}
		if (funcion.getFechaHora() == null || !funcion.getFechaHora().isAfter(LocalDateTime.now())) {
			throw new RuntimeException("La función ya finalizó o el horario ya pasó");
		}
	}

	private void validarAsientoPerteneceASala(FuncionDTO funcion, AsientoDTO asiento) {
		if (asiento.getIdSala() == null || !asiento.getIdSala().equals(funcion.getIdSala())) {
			throw new RuntimeException("El asiento no pertenece a la sala de la función");
		}
	}

	private void validarIdCompra(String idCompra) {
		if (idCompra == null || idCompra.isBlank()) {
			throw new RuntimeException("La compra es obligatoria");
		}
	}

	private void validarMetodoPago(PagoCompraDTO pago) {
		if (pago == null || pago.getMetodoPago() == null || pago.getMetodoPago().isBlank()) {
			throw new RuntimeException("El método de pago es obligatorio");
		}
		String metodo = pago.getMetodoPago().trim().toUpperCase();
		if (!METODOS_PAGO.contains(metodo)) {
			throw new RuntimeException("Método de pago no soportado");
		}
		pago.setMetodoPago(metodo);
	}

	private void expirarApartadoSiAplica(String idCompra) {
		LocalDateTime ahora = LocalDateTime.now();
		List<Reserva> pendientes = repo.findByIdCompraAndEstado(idCompra, ESTADO_PENDIENTE);
		for (Reserva reserva : pendientes) {
			if (reserva.getFechaExpiracion() != null && reserva.getFechaExpiracion().isBefore(ahora)) {
				reserva.setEstado(ESTADO_CANCELADA);
				repo.save(reserva);
			}
		}
	}

	private ReservaLoteResponseDTO construirRespuestaLote(
			String idCompra,
			Integer idFuncion,
			List<ReservaDTO> reservas,
			String estadoCompra,
			LocalDateTime expiracion) {
		ReservaLoteResponseDTO response = new ReservaLoteResponseDTO();
		response.setIdCompra(idCompra);
		response.setIdFuncion(idFuncion);
		response.setCantidadEntradas(reservas.size());
		response.setPrecioTotalCompra(reservas.stream()
				.map(ReservaDTO::getPrecioTotal)
				.filter(precio -> precio != null)
				.reduce(BigDecimal.ZERO, BigDecimal::add));
		response.setEstadoCompra(estadoCompra);
		response.setFechaExpiracion(expiracion);
		response.setSegundosRestantes(calcularSegundosRestantes(expiracion));
		response.setReservas(reservas);
		return response;
	}

	private CompraCheckoutDTO construirCheckout(String idCompra, List<Reserva> reservas) {
		Reserva referencia = reservas.get(0);
		LocalDateTime expiracion = reservas.stream()
				.map(Reserva::getFechaExpiracion)
				.filter(fecha -> fecha != null)
				.findFirst()
				.orElse(null);
		long segundosRestantes = calcularSegundosRestantes(expiracion);
		boolean expirada = reservas.stream().allMatch(r -> ESTADO_CANCELADA.equals(r.getEstado()))
				&& reservas.stream().anyMatch(r -> r.getFechaExpiracion() != null);
		boolean pagable = reservas.stream().anyMatch(r -> ESTADO_PENDIENTE.equals(r.getEstado()))
				&& segundosRestantes > 0;

		CompraCheckoutDTO dto = new CompraCheckoutDTO();
		dto.setIdCompra(idCompra);
		dto.setIdFuncion(referencia.getIdFuncion());
		dto.setNombreCliente(referencia.getNombreCliente());
		dto.setEmailCliente(referencia.getEmailCliente());
		dto.setCantidadEntradas(reservas.size());
		dto.setPrecioTotalCompra(reservas.stream()
				.map(Reserva::getPrecioTotal)
				.filter(precio -> precio != null)
				.reduce(BigDecimal.ZERO, BigDecimal::add));
		dto.setEstadoCompra(determinarEstadoCompra(reservas));
		dto.setFechaReserva(referencia.getFechaReserva());
		dto.setFechaExpiracion(expiracion);
		dto.setSegundosRestantes(segundosRestantes);
		dto.setExpirada(expirada);
		dto.setPagable(pagable);
		dto.setEntradas(construirEntradas(reservas));

		FuncionDTO funcion = funcionClient.buscarFuncionPorId(referencia.getIdFuncion());
		if (funcion != null) {
			dto.setFechaHoraFuncion(funcion.getFechaHora());
			dto.setIdPeli(funcion.getIdPeli());
			if (funcion.getIdPeli() != null) {
				PeliculaDTO pelicula = peliculaClient.buscarPeliPorId(funcion.getIdPeli());
				if (pelicula != null) {
					dto.setNombrePelicula(pelicula.getNombrePeli());
				}
			}
		}
		return dto;
	}

	private List<EntradaValidacionDTO> construirEntradas(List<Reserva> reservas) {
		List<EntradaValidacionDTO> entradas = new ArrayList<>();
		for (Reserva reserva : reservas) {
			EntradaValidacionDTO entrada = new EntradaValidacionDTO();
			entrada.setIdReserva(reserva.getIdReserva());
			entrada.setIdAsiento(reserva.getIdAsiento());
			entrada.setEstado(reserva.getEstado());
			AsientoDTO asiento = asientoClient.buscarAsientoPorId(reserva.getIdAsiento());
			if (asiento != null) {
				entrada.setFila(asiento.getFila());
				entrada.setNumero(asiento.getNumero());
			}
			entradas.add(entrada);
		}
		return entradas;
	}

	private String determinarEstadoCompra(List<Reserva> reservas) {
		if (reservas.stream().anyMatch(r -> ESTADO_PENDIENTE.equals(r.getEstado()))) {
			return ESTADO_PENDIENTE;
		}
		if (reservas.stream().allMatch(r -> ESTADO_CONFIRMADA.equals(r.getEstado()))) {
			return ESTADO_CONFIRMADA;
		}
		if (reservas.stream().allMatch(r -> ESTADO_VALIDADA.equals(r.getEstado()))) {
			return ESTADO_VALIDADA;
		}
		if (reservas.stream().allMatch(r -> ESTADO_CANCELADA.equals(r.getEstado()))) {
			return ESTADO_CANCELADA;
		}
		return "MIXTO";
	}

	private long calcularSegundosRestantes(LocalDateTime expiracion) {
		if (expiracion == null) {
			return 0;
		}
		long restantes = java.time.Duration.between(LocalDateTime.now(), expiracion).getSeconds();
		return Math.max(0, restantes);
	}

	private CompraValidacionDTO construirValidacion(String idCompra, List<Reserva> reservas, String resultadoForzado) {
		CompraValidacionDTO dto = new CompraValidacionDTO();
		dto.setIdCompra(idCompra);

		if (reservas == null || reservas.isEmpty()) {
			dto.setResultado(RESULTADO_NO_ENCONTRADA);
			dto.setAdmisible(false);
			dto.setMensaje("No se encontró la compra indicada.");
			return dto;
		}

		String resultado = resultadoForzado != null ? resultadoForzado : determinarResultado(reservas);
		dto.setResultado(resultado);
		dto.setAdmisible(RESULTADO_ADMISIBLE.equals(resultado));
		dto.setMensaje(mensajeParaResultado(resultado));

		Reserva referencia = reservas.get(0);
		dto.setNombreCliente(referencia.getNombreCliente());
		dto.setEmailCliente(referencia.getEmailCliente());
		dto.setCantidadEntradas(reservas.size());
		dto.setPrecioTotalCompra(reservas.stream()
				.map(Reserva::getPrecioTotal)
				.filter(precio -> precio != null)
				.reduce(BigDecimal.ZERO, BigDecimal::add));
		dto.setIdFuncion(referencia.getIdFuncion());
		dto.setFechaReserva(referencia.getFechaReserva());
		dto.setFechaValidacion(reservas.stream()
				.map(Reserva::getFechaValidacion)
				.filter(fecha -> fecha != null)
				.findFirst()
				.orElse(null));

		FuncionDTO funcion = funcionClient.buscarFuncionPorId(referencia.getIdFuncion());
		if (funcion != null) {
			dto.setFechaHoraFuncion(funcion.getFechaHora());
			if (funcion.getIdPeli() != null) {
				PeliculaDTO pelicula = peliculaClient.buscarPeliPorId(funcion.getIdPeli());
				if (pelicula != null) {
					dto.setNombrePelicula(pelicula.getNombrePeli());
				}
			}
		}

		dto.setEntradas(construirEntradas(reservas));
		return dto;
	}

	private String determinarResultado(List<Reserva> reservas) {
		boolean tienePendiente = reservas.stream().anyMatch(r -> ESTADO_PENDIENTE.equals(r.getEstado()));
		if (tienePendiente) {
			return RESULTADO_CANCELADA;
		}
		boolean tieneConfirmada = reservas.stream().anyMatch(r -> ESTADO_CONFIRMADA.equals(r.getEstado()));
		boolean todasValidadas = reservas.stream().allMatch(r -> ESTADO_VALIDADA.equals(r.getEstado()));
		boolean todasCanceladas = reservas.stream().allMatch(r -> ESTADO_CANCELADA.equals(r.getEstado()));

		if (tieneConfirmada) {
			return RESULTADO_ADMISIBLE;
		}
		if (todasValidadas) {
			return RESULTADO_YA_UTILIZADA;
		}
		if (todasCanceladas) {
			return RESULTADO_CANCELADA;
		}
		return RESULTADO_YA_UTILIZADA;
	}

	private String mensajeParaResultado(String resultado) {
		return switch (resultado) {
			case RESULTADO_ADMISIBLE -> "Compra válida. Puede ingresar al cine.";
			case RESULTADO_ADMITIDA -> "Entrada admitida correctamente.";
			case RESULTADO_YA_UTILIZADA -> "Esta compra ya fue utilizada.";
			case RESULTADO_CANCELADA -> "La compra está cancelada o pendiente de pago.";
			default -> "No se encontró la compra indicada.";
		};
	}

	private void validarAsientoDisponible(int idFuncion, int idAsiento) {
		boolean ocupado = repo.existsByIdFuncionAndIdAsientoAndEstadoIn(
				idFuncion,
				idAsiento,
				List.of(ESTADO_CONFIRMADA, ESTADO_PENDIENTE, ESTADO_VALIDADA));

		if (ocupado) {
			throw new RuntimeException("El asiento ya está reservado para esta función");
		}
	}

	private ReservaDTO toDTO(Reserva reserva) {
		ReservaDTO dto = new ReservaDTO();
		dto.setIdReserva(reserva.getIdReserva());
		dto.setIdFuncion(reserva.getIdFuncion());
		dto.setIdAsiento(reserva.getIdAsiento());
		dto.setNombreCliente(reserva.getNombreCliente());
		dto.setEmailCliente(reserva.getEmailCliente());
		dto.setDocumentoCliente(reserva.getDocumentoCliente());
		dto.setFechaReserva(reserva.getFechaReserva());
		dto.setPrecioTotal(reserva.getPrecioTotal());
		dto.setEstado(reserva.getEstado());
		dto.setIdCompra(reserva.getIdCompra());
		dto.setFechaValidacion(reserva.getFechaValidacion());
		dto.setFechaExpiracion(reserva.getFechaExpiracion());
		dto.setFechaPago(reserva.getFechaPago());
		dto.setMetodoPago(reserva.getMetodoPago());
		return dto;
	}

}