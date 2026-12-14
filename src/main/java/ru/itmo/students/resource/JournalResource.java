package ru.itmo.students.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import ru.itmo.students.dto.JournalEntryDto;
import ru.itmo.students.service.JournalService;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Path("/journal")
@Produces(MediaType.APPLICATION_JSON)
public class JournalResource {

    @Inject
    JournalService service;

    @GET
    @RolesAllowed("ADMIN")
    public Response list(@QueryParam("page") @DefaultValue("0") int page,
                         @QueryParam("size") @DefaultValue("20") int size,
                         @QueryParam("isu") String isu,
                         @QueryParam("action") String action) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        List<JournalEntryDto> content = service.list(safePage, safeSize, isu, action);
        long total = service.count(isu, action);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", content);
        body.put("total", total);
        body.put("page", safePage);
        body.put("size", safeSize);
        return Response.ok(body).build();
    }

    @GET
    @Path("/recent-events")
    @RolesAllowed({"USER", "ADMIN"})
    public List<JournalEntryDto> getEvents(@QueryParam("lastId") @DefaultValue("0") long lastId) {
        List<JournalEntryDto> all = service.list(0, 10, null, null);
        return all.stream()
                .filter(e -> e.id > lastId)
                .collect(java.util.stream.Collectors.toList());
    }
}