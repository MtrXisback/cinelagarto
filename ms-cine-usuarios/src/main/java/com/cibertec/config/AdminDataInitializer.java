package com.cibertec.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.cibertec.model.Usuario;
import com.cibertec.repository.UsuarioRepository;

@Component
public class AdminDataInitializer implements ApplicationRunner {

	private static final String ROL_ADMIN = "ADMIN";

	private final UsuarioRepository usuarioRepository;
	private final PasswordEncoder passwordEncoder;

	@Value("${app.admin.email:admin@cinelagarto.com}")
	private String adminEmail;

	@Value("${app.admin.password:admin123}")
	private String adminPassword;

	@Value("${app.admin.nombre:Admin Lagarto}")
	private String adminNombre;

	public AdminDataInitializer(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder) {
		this.usuarioRepository = usuarioRepository;
		this.passwordEncoder = passwordEncoder;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (usuarioRepository.existsByEmail(adminEmail)) {
			return;
		}

		Usuario admin = new Usuario();
		admin.setNombre(adminNombre);
		admin.setEmail(adminEmail);
		admin.setPassword(passwordEncoder.encode(adminPassword));
		admin.setRol(ROL_ADMIN);

		usuarioRepository.save(admin);
		System.out.println("Usuario ADMIN creado: " + adminEmail);
	}

}