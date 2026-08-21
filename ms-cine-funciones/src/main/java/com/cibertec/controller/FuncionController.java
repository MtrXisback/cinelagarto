package com.cibertec.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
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

import com.cibertec.dto.FuncionDTO;
import com.cibertec.service.FuncionService;

@RestController
@RequestMapping("cine/funciones")
public class FuncionController {

	@Autowired
	private FuncionService serv;

	@GetMapping
	public ResponseEntity<List<FuncionDTO>> listar() {
		return new ResponseEntity<>(serv.listar(), HttpStatus.OK);
	}

	@GetMapping("/{id}")
	public ResponseEntity<FuncionDTO> buscarPorId(@PathVariable("id") int id) {
		return serv.buscarPorId(id)
				.map(funcion -> new ResponseEntity<>(funcion, HttpStatus.OK))
				.orElse(new ResponseEntity<>(HttpStatus.NOT_FOUND));
	}

	@PostMapping
	public ResponseEntity<FuncionDTO> registrar(@RequestBody FuncionDTO dto) {
		return new ResponseEntity<>(serv.registrar(dto), HttpStatus.CREATED);
	}

	@PutMapping
	public ResponseEntity<FuncionDTO> actualizar(@RequestBody FuncionDTO dto) {
		return new ResponseEntity<>(serv.actualizar(dto), HttpStatus.OK);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> eliminar(@PathVariable("id") int id) {
		if (serv.buscarPorId(id).isPresent()) {
			serv.eliminar(id);
			return new ResponseEntity<>(HttpStatus.NO_CONTENT);
		}
		return new ResponseEntity<>(HttpStatus.NOT_FOUND);
	}

	@GetMapping("/buscar-sala")
	public ResponseEntity<List<FuncionDTO>> buscarPorSala(@RequestParam("idSala") int idSala) {
		return new ResponseEntity<>(serv.listarPorSala(idSala), HttpStatus.OK);
	}

	@GetMapping("/buscar-pelicula")
	public ResponseEntity<List<FuncionDTO>> buscarPorPelicula(@RequestParam("idPeli") int idPeli) {
		return new ResponseEntity<>(serv.listarPorPelicula(idPeli), HttpStatus.OK);
	}

	@GetMapping("/buscar-fecha")
	public ResponseEntity<List<FuncionDTO>> buscarPorFecha(
			@RequestParam("desde") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime desde,
			@RequestParam("hasta") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime hasta) {
		return new ResponseEntity<>(serv.listarPorRangoFecha(desde, hasta), HttpStatus.OK);
	}

	@GetMapping("/buscar-sala-fecha")
	public ResponseEntity<List<FuncionDTO>> buscarPorSalaYFecha(
			@RequestParam("idSala") int idSala,
			@RequestParam("desde") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime desde,
			@RequestParam("hasta") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime hasta) {
		return new ResponseEntity<>(serv.listarPorSalaYRangoFecha(idSala, desde, hasta), HttpStatus.OK);
	}

}