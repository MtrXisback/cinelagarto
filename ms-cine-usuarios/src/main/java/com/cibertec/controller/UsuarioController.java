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
import org.springframework.web.bind.annotation.RestController;

import com.cibertec.dto.LoginDTO;
import com.cibertec.dto.LoginResponseDTO;
import com.cibertec.dto.RegistroDTO;
import com.cibertec.dto.UsuarioDTO;
import com.cibertec.service.UsuarioService;

@RestController
@RequestMapping("cine/usuarios")
public class UsuarioController {

	@Autowired
	private UsuarioService serv;

	@GetMapping
	public ResponseEntity<List<UsuarioDTO>> listar() {
		return new ResponseEntity<>(serv.listar(), HttpStatus.OK);
	}

	@GetMapping("/{id}")
	public ResponseEntity<UsuarioDTO> buscarPorId(@PathVariable("id") int id) {
		return serv.buscarPorId(id)
				.map(usuario -> new ResponseEntity<>(usuario, HttpStatus.OK))
				.orElse(new ResponseEntity<>(HttpStatus.NOT_FOUND));
	}

	@PostMapping("/registro")
	public ResponseEntity<UsuarioDTO> registrar(@RequestBody RegistroDTO dto) {
		return new ResponseEntity<>(serv.registrar(dto), HttpStatus.CREATED);
	}

	@PostMapping("/login")
	public ResponseEntity<LoginResponseDTO> login(@RequestBody LoginDTO dto) {
		return new ResponseEntity<>(serv.login(dto), HttpStatus.OK);
	}

	@PutMapping
	public ResponseEntity<UsuarioDTO> actualizar(@RequestBody UsuarioDTO dto) {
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

}