package com.cibertec.filter;

import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import com.cibertec.security.JwtService;

import io.jsonwebtoken.Claims;
import reactor.core.publisher.Mono;

@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

	private static final String ROL_ADMIN = "ADMIN";
	private static final String BEARER_PREFIX = "Bearer ";

	@Autowired
	private JwtService jwtService;

	@Override
	public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
		ServerHttpRequest request = exchange.getRequest();
		String path = request.getURI().getPath();
		HttpMethod method = request.getMethod();

		if (esRutaPublica(path, method)) {
			return chain.filter(exchange);
		}

		String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
		if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
			return responderError(exchange, HttpStatus.UNAUTHORIZED,
					"Token JWT requerido. Envíe el header Authorization: Bearer {token}");
		}

		String token = authHeader.substring(BEARER_PREFIX.length());
		if (!jwtService.esTokenValido(token)) {
			return responderError(exchange, HttpStatus.UNAUTHORIZED, "Token JWT inválido o expirado");
		}

		Claims claims = jwtService.extraerClaims(token);
		String rol = claims.get("rol", String.class);

		if (requiereAdmin(path, method) && !ROL_ADMIN.equals(rol)) {
			return responderError(exchange, HttpStatus.FORBIDDEN, "Se requiere rol ADMIN para esta operación");
		}

		ServerHttpRequest requestConUsuario = request.mutate()
				.header("X-User-Id", String.valueOf(claims.get("idUsuario")))
				.header("X-User-Rol", rol)
				.header("X-User-Email", claims.getSubject())
				.header("X-User-Nombre", String.valueOf(claims.get("nombre")))
				.build();

		return chain.filter(exchange.mutate().request(requestConUsuario).build());
	}

	private boolean esRutaPublica(String path, HttpMethod method) {
		if (HttpMethod.OPTIONS.equals(method)) {
			return true;
		}
		if (HttpMethod.POST.equals(method)
				&& (path.equals("/cine/usuarios/registro") || path.equals("/cine/usuarios/login"))) {
			return true;
		}
		return HttpMethod.GET.equals(method) && path.startsWith("/cine/");
	}

	private boolean requiereAdmin(String path, HttpMethod method) {
		if (HttpMethod.GET.equals(method) || HttpMethod.OPTIONS.equals(method)) {
			return false;
		}
		if (HttpMethod.PUT.equals(method) && path.startsWith("/cine/reservas/compra/") && path.endsWith("/validar")) {
			return true;
		}
		if (path.startsWith("/cine/reservas")) {
			return false;
		}
		if (HttpMethod.POST.equals(method)
				&& (path.equals("/cine/usuarios/registro") || path.equals("/cine/usuarios/login"))) {
			return false;
		}
		return path.startsWith("/cine/");
	}

	private Mono<Void> responderError(ServerWebExchange exchange, HttpStatus status, String mensaje) {
		exchange.getResponse().setStatusCode(status);
		exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
		String body = String.format("{\"error\":\"%s\",\"mensaje\":\"%s\"}", status.getReasonPhrase(), mensaje);
		return exchange.getResponse()
				.writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8))));
	}

	@Override
	public int getOrder() {
		return -100;
	}

}