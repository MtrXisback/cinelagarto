package com.cibertec.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.cibertec.dto.LoginDTO;
import com.cibertec.dto.LoginResponseDTO;
import com.cibertec.dto.RegistroDTO;
import com.cibertec.dto.UsuarioDTO;
import com.cibertec.model.Usuario;
import com.cibertec.repository.UsuarioRepository;
import com.cibertec.security.JwtService;

@Service
public class UsuarioService {

	private static final String ROL_CLIENTE = "CLIENTE";
	private static final String ROL_ADMIN = "ADMIN";

	@Autowired
	private UsuarioRepository repo;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@Autowired
	private JwtService jwtService;

	public List<UsuarioDTO> listar() {
		return repo.findAll().stream().map(this::toDTO).toList();
	}

	public Optional<UsuarioDTO> buscarPorId(int id) {
		return repo.findById(id).map(this::toDTO);
	}

	public UsuarioDTO registrar(RegistroDTO dto) {
		validarRegistro(dto);

		Usuario usuario = new Usuario();
		usuario.setNombre(dto.getNombre());
		usuario.setEmail(dto.getEmail());
		usuario.setPassword(passwordEncoder.encode(dto.getPassword()));
		usuario.setRol(dto.getRol() != null ? dto.getRol() : ROL_CLIENTE);

		return toDTO(repo.save(usuario));
	}

	public LoginResponseDTO login(LoginDTO dto) {
		if (dto.getEmail() == null || dto.getPassword() == null) {
			throw new RuntimeException("Email y contraseña son obligatorios");
		}

		Usuario usuario = repo.findByEmail(dto.getEmail())
				.orElseThrow(() -> new RuntimeException("Credenciales inválidas"));

		if (!passwordEncoder.matches(dto.getPassword(), usuario.getPassword())) {
			throw new RuntimeException("Credenciales inválidas");
		}

		LoginResponseDTO response = new LoginResponseDTO();
		response.setToken(jwtService.generarToken(usuario));
		response.setIdUsuario(usuario.getIdUsuario());
		response.setNombre(usuario.getNombre());
		response.setEmail(usuario.getEmail());
		response.setRol(usuario.getRol());

		return response;
	}

	public UsuarioDTO actualizar(UsuarioDTO dto) {
		return repo.findById(dto.getIdUsuario())
				.map(usuarioExistente -> {
					if (dto.getNombre() != null) {
						usuarioExistente.setNombre(dto.getNombre());
					}
					if (dto.getEmail() != null) {
						usuarioExistente.setEmail(dto.getEmail());
					}
					if (dto.getRol() != null) {
						usuarioExistente.setRol(dto.getRol());
					}
					return toDTO(repo.save(usuarioExistente));
				})
				.orElseThrow(() -> new RuntimeException("No se encontró el usuario con ID: " + dto.getIdUsuario()));
	}

	public void eliminar(int id) {
		repo.deleteById(id);
	}

	private void validarRegistro(RegistroDTO dto) {
		if (dto.getNombre() == null || dto.getNombre().isBlank()) {
			throw new RuntimeException("El nombre es obligatorio");
		}
		if (dto.getEmail() == null || dto.getEmail().isBlank()) {
			throw new RuntimeException("El email es obligatorio");
		}
		if (dto.getPassword() == null || dto.getPassword().length() < 6) {
			throw new RuntimeException("La contraseña debe tener al menos 6 caracteres");
		}
		if (repo.existsByEmail(dto.getEmail())) {
			throw new RuntimeException("El email ya está registrado");
		}
		if (dto.getRol() != null && !ROL_CLIENTE.equals(dto.getRol()) && !ROL_ADMIN.equals(dto.getRol())) {
			throw new RuntimeException("Rol inválido. Use CLIENTE o ADMIN");
		}
	}

	private UsuarioDTO toDTO(Usuario usuario) {
		UsuarioDTO dto = new UsuarioDTO();
		dto.setIdUsuario(usuario.getIdUsuario());
		dto.setNombre(usuario.getNombre());
		dto.setEmail(usuario.getEmail());
		dto.setRol(usuario.getRol());
		return dto;
	}

}