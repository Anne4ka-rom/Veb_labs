package ru.itmo.students.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import ru.itmo.students.dto.StudentDto;
import ru.itmo.students.service.StudentService;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Path("/students")
@Produces(MediaType.APPLICATION_JSON)
public class StudentResource {

    private static final Set<String> ALLOWED_SORT =
            Set.of("isu", "name", "num_group", "room", "apart", "moveInDate");
    private static final Set<String> ALLOWED_ORDER = Set.of("asc", "desc");
    private static final int MAX_SIZE = 100;

    @Inject StudentService service;
    @Context SecurityContext ctx;

    @GET
    @RolesAllowed({"USER", "ADMIN"})
    public Response list(@QueryParam("name") String name,
                         @QueryParam("num_group") String group,
                         @QueryParam("isu") String isu,
                         @QueryParam("room") Integer room,
                         @QueryParam("apart") String apart,
                         @QueryParam("foreignStudent") Boolean foreignStudent,
                         @QueryParam("sort") @DefaultValue("isu") String sort,
                         @QueryParam("order") @DefaultValue("asc") String order,
                         @QueryParam("page") @DefaultValue("0") int page,
                         @QueryParam("size") @DefaultValue("20") int size) {

        if (sort == null || !ALLOWED_SORT.contains(sort))
            return error(400, "sort: допустимые значения " + ALLOWED_SORT);
        String normalizedOrder = order == null ? "asc" : order.toLowerCase();
        if (!ALLOWED_ORDER.contains(normalizedOrder))
            return error(400, "order: допустимые значения " + ALLOWED_ORDER);
        if (room != null && (room < 1 || room > 1000))
            return error(400, "room: 1-1000");

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_SIZE);

        List<StudentDto> content = service.getAll(name, group, isu, room, apart, foreignStudent,
                sort, normalizedOrder, safePage, safeSize);
        long total = service.count(name, group, isu, room, apart, foreignStudent);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("content", content);
        body.put("total", total);
        body.put("page", safePage);
        body.put("size", safeSize);
        return Response.ok(body).build();
    }

    @GET
    @Path("/{isu}")
    @RolesAllowed({"USER", "ADMIN"})
    public StudentDto get(@PathParam("isu") String isu) {
        return service.getByIsu(isu);
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public Response create(StudentDto student) {
        return Response.status(201).entity(service.create(student, ctx)).build();
    }

    @PUT
    @Path("/{isu}")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public StudentDto update(@PathParam("isu") String isu, StudentDto student) {
        return service.update(isu, student, ctx);
    }

    @PATCH
    @Path("/{isu}")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed("ADMIN")
    public StudentDto patch(@PathParam("isu") String isu, StudentDto student) {
        return service.patch(isu, student, ctx);
    }

    @DELETE
    @Path("/{isu}")
    @RolesAllowed("ADMIN")
    public Response delete(@PathParam("isu") String isu) {
        service.delete(isu, ctx);
        return Response.noContent().build();
    }

    @POST
    @Path("/import")
    @Consumes(MediaType.TEXT_PLAIN)
    @RolesAllowed("ADMIN")
    public Response importCsv(String csvText) {
        if (csvText == null || csvText.trim().isEmpty()) {
            return error(400, "Пустой CSV");
        }

        String[] lines = csvText.split("\n");
        if (lines.length < 2) return error(400, "Недостаточно строк в CSV");

        int created = 0, conflicts = 0, failed = 0;
        List<Map<String, String>> errors = new ArrayList<>();

        for (int i = 1; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.isEmpty()) continue;

            String[] parts = line.split(",", -1);
            if (parts.length < 8) { failed++; continue; }

            StudentDto s = new StudentDto();
            s.setIsu(parts[0].trim());
            s.setName(parts[1].trim().replace("\"", ""));
            s.setNumGroup(parts[2].trim());
            s.setApart(parts[3].trim());
            s.setRoom(parts[4].trim());
            s.setMoveInDate(parts[5].trim());
            s.setForeignStudent(Boolean.parseBoolean(parts[6].trim()));
            s.setNotes(parts[7].trim().replace("\"", ""));

            try {
                service.create(s, ctx);
                created++;
            } catch (Exception e) {
                if (e.getMessage() != null && e.getMessage().contains("уже существует")) {
                    conflicts++;
                } else {
                    failed++;
                    Map<String, String> err = new LinkedHashMap<>();
                    err.put("isu", s.getIsu());
                    err.put("reason", e.getMessage());
                    errors.add(err);
                }
            }
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("created", created);
        body.put("conflicts", conflicts);
        body.put("failed", failed);
        body.put("errors", errors);
        return Response.ok(body).build();
    }

    private Response error(int status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", message);
        body.put("status", status);
        return Response.status(status).entity(body).build();
    }
}