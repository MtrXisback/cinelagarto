package com.cibertec.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.cibertec.dto.CompraCheckoutDTO;
import com.cibertec.dto.CompraValidacionDTO;
import com.cibertec.dto.PagoCompraDTO;
import com.cibertec.dto.ReservaDTO;
import com.cibertec.dto.ReservaLoteDTO;
import com.cibertec.dto.ReservaLoteResponseDTO;
import com.cibertec.service.ReservaService;

@RestController
@RequestMapping("cine/reservas")
public class ReservaController {

	@Autowired
	private ReservaService serv;

	@GetMapping
	public ResponseEntity<List<ReservaDTO>> listar() {
		return new ResponseEntity<>(serv.listar(), HttpStatus.OK);
	}

	@GetMapping("/{id}")
	public ResponseEntity<ReservaDTO> buscarPorId(@PathVariable("id") int id) {
		return serv.buscarPorId(id)
				.map(reserva -> new ResponseEntity<>(reserva, HttpStatus.OK))
				.orElse(new ResponseEntity<>(HttpStatus.NOT_FOUND));
	}

	@PostMapping
	public ResponseEntity<ReservaDTO> registrar(@RequestBody ReservaDTO dto) {
		return new ResponseEntity<>(serv.registrar(dto), HttpStatus.CREATED);
	}

	@PostMapping("/lote")
	public ResponseEntity<ReservaLoteResponseDTO> registrarLote(@RequestBody ReservaLoteDTO dto) {
		return new ResponseEntity<>(serv.registrarLote(dto), HttpStatus.CREATED);
	}

	@PutMapping("/lote/{idCompra}/cancelar")
	public ResponseEntity<ReservaLoteResponseDTO> cancelarLote(@PathVariable("idCompra") String idCompra) {
		return new ResponseEntity<>(serv.cancelarLote(idCompra), HttpStatus.OK);
	}

	@GetMapping("/compra/{idCompra}/checkout")
	public ResponseEntity<CompraCheckoutDTO> obtenerCheckout(@PathVariable("idCompra") String idCompra) {
		return new ResponseEntity<>(serv.obtenerCheckout(idCompra), HttpStatus.OK);
	}

	@PostMapping("/compra/{idCompra}/pagar")
	public ResponseEntity<CompraCheckoutDTO> pagarCompra(
			@PathVariable("idCompra") String idCompra,
			@RequestBody PagoCompraDTO pago) {
		return new ResponseEntity<>(serv.pagarCompra(idCompra, pago), HttpStatus.OK);
	}

	@GetMapping("/compra/{idCompra}/consultar")
	public ResponseEntity<CompraValidacionDTO> consultarCompra(@PathVariable("idCompra") String idCompra) {
		return new ResponseEntity<>(serv.consultarCompra(idCompra), HttpStatus.OK);
	}

	@PutMapping("/compra/{idCompra}/validar")
	public ResponseEntity<CompraValidacionDTO> validarCompra(@PathVariable("idCompra") String idCompra) {
		return new ResponseEntity<>(serv.validarCompra(idCompra), HttpStatus.OK);
	}

	@PutMapping
	public ResponseEntity<ReservaDTO> actualizar(@RequestBody ReservaDTO dto) {
		return new ResponseEntity<>(serv.actualizar(dto), HttpStatus.OK);
	}

	@PutMapping("/{id}/cancelar")
	public ResponseEntity<ReservaDTO> cancelar(@PathVariable("id") int id) {
		if (serv.buscarPorId(id).isPresent()) {
			return new ResponseEntity<>(serv.cancelar(id), HttpStatus.OK);
		}
		return new ResponseEntity<>(HttpStatus.NOT_FOUND);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> eliminar(@PathVariable("id") int id) {
		if (serv.buscarPorId(id).isPresent()) {
			serv.eliminar(id);
			return new ResponseEntity<>(HttpStatus.NO_CONTENT);
		}
		return new ResponseEntity<>(HttpStatus.NOT_FOUND);
	}

	@GetMapping("/buscar-funcion")
	public ResponseEntity<List<ReservaDTO>> buscarPorFuncion(@RequestParam("idFuncion") int idFuncion) {
		return new ResponseEntity<>(serv.listarPorFuncion(idFuncion), HttpStatus.OK);
	}

	@GetMapping("/buscar-asiento")
	public ResponseEntity<List<ReservaDTO>> buscarPorAsiento(@RequestParam("idAsiento") int idAsiento) {
		return new ResponseEntity<>(serv.listarPorAsiento(idAsiento), HttpStatus.OK);
	}

	@GetMapping("/activas-funcion")
	public ResponseEntity<List<ReservaDTO>> buscarActivasPorFuncion(@RequestParam("idFuncion") int idFuncion) {
		return new ResponseEntity<>(serv.listarActivasPorFuncion(idFuncion), HttpStatus.OK);
	}

	@GetMapping("/asientos-ocupados")
	public ResponseEntity<List<Integer>> listarAsientosOcupados(@RequestParam("idFuncion") int idFuncion) {
		return new ResponseEntity<>(serv.listarAsientosOcupados(idFuncion), HttpStatus.OK);
	}

}