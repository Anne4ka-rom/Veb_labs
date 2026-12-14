package ru.itmo.students.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import ru.itmo.students.dto.StudentEvent;
import ru.itmo.students.repository.EventRepository;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Path("/events")
@Produces(MediaType.APPLICATION_JSON)
public class EventResource {

    @Inject
    EventRepository events;

    @GET
    @RolesAllowed("ADMIN")
    public Response list(@QueryParam("page") @DefaultValue("0") int page,
                         @QueryParam("size") @DefaultValue("20") int size,
                         @QueryParam("isu") String isu,
                         @QueryParam("action") String action) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);

        List<StudentEvent> content = events.find(safePage, safeSize, isu, action);
        long total = events.count(isu, action);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", content);
        body.put("total", total);
        body.put("page", safePage);
        body.put("size", safeSize);
        return Response.ok(body).build();
    }
}
