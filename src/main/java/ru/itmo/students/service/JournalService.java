package ru.itmo.students.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import ru.itmo.students.dto.JournalEntryDto;
import ru.itmo.students.repository.JournalRepository;

import java.util.List;

@ApplicationScoped
public class JournalService {

    @Inject JournalRepository repo;

    public void log(String action, String studentIsu, String studentName,
                    String actorIsu, String actorRole) {
        repo.insert(action, studentIsu, studentName, actorIsu, actorRole);
    }

    public List<JournalEntryDto> list(int page, int size, String studentIsu, String action) {
        return repo.find(page, size, studentIsu, action);
    }

    public long count(String studentIsu, String action) {
        return repo.count(studentIsu, action);
    }
}

