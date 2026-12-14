package ru.itmo.students.security;

import io.jsonwebtoken.Claims;
import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.Cookie;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;

import java.io.IOException;
import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;

@Provider
@Priority(Priorities.AUTHENTICATION)
public class JwtFilter implements ContainerRequestFilter {

    public static final String ACCESS_COOKIE = "accessToken";

    @jakarta.ws.rs.core.Context
    jakarta.ws.rs.container.ResourceInfo resource;

    @Inject
    JwtUtil jwtUtil;

    @Override
    public void filter(ContainerRequestContext requestContext) throws IOException {
        String path = requestContext.getUriInfo().getPath();
        if (path.startsWith("auth/") || path.startsWith("/auth/")) {
            return; // /auth/* сами разбирают свои cookie (login, register, refresh, me, logout)
        }

        // Токен берём из HttpOnly-cookie, а не из заголовка Authorization
        Cookie cookie = requestContext.getCookies().get(ACCESS_COOKIE);
        if (cookie == null || cookie.getValue() == null || cookie.getValue().isBlank()) {
            unauthorized(requestContext);
            return;
        }

        final Claims claims = jwtUtil.parse(cookie.getValue());
        if (claims == null || !"access".equals(claims.get("type", String.class))) {
            // токен невалиден или истёк -> 401, фронт попробует /auth/refresh
            unauthorized(requestContext);
            return;
        }

        final String isu = claims.getSubject();
        final String role = claims.get("role", String.class);
        if (isu == null || role == null) {
            unauthorized(requestContext);
            return;
        }

        var roles = resource.getResourceMethod().getAnnotation(jakarta.annotation.security.RolesAllowed.class);
        if (roles != null && !java.util.Arrays.asList(roles.value()).contains(role)) {
            requestContext.abortWith(Response.status(403).type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", "Недостаточно прав")).build());
            return;
        }

        requestContext.setSecurityContext(new SecurityContext() {
            @Override public Principal getUserPrincipal() { return () -> isu; }
            @Override public boolean isUserInRole(String r) { return r.equals(role); }
            @Override public boolean isSecure() {
                return requestContext.getUriInfo().getBaseUri().getScheme().equals("https");
            }
            @Override public String getAuthenticationScheme() { return "Cookie"; }
        });
    }

    private void unauthorized(ContainerRequestContext ctx) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "Требуется авторизация");
        body.put("status", 401);
        ctx.abortWith(Response.status(401).type(MediaType.APPLICATION_JSON).entity(body).build());
    }
}