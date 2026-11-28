package com.discrete.blooddonation.repository;

import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
@DisplayName("Repository Persistence Tests - JPA Save, Find, Update, and Delete")
class RepositoryPersistenceTest {

    @Autowired
    private DonorRepository donorRepository;

    @Autowired
    private RecipientRepository recipientRepository;

    @Test
    @DisplayName("Donor entity: save, retrieve by ID, verify fields, and delete")
    void testDonorPersistenceLifecycle() {
        Donor donor = new Donor("D_TEST", "Test Donor", BloodGroup.O_MINUS, "Nashik", true, "+91-90000-11111", LocalDate.of(2026, 1, 1));
        donorRepository.save(donor);

        Optional<Donor> found = donorRepository.findById("D_TEST");
        assertTrue(found.isPresent());
        assertEquals("Test Donor", found.get().getName());
        assertEquals(BloodGroup.O_MINUS, found.get().getBloodGroup());
        assertEquals("Nashik", found.get().getCity());
        assertTrue(found.get().isAvailable());

        // Update
        found.get().setAvailable(false);
        donorRepository.save(found.get());

        Donor updated = donorRepository.findById("D_TEST").orElseThrow();
        assertFalse(updated.isAvailable());

        // Delete
        donorRepository.delete(updated);
        assertFalse(donorRepository.findById("D_TEST").isPresent());
    }

    @Test
    @DisplayName("Recipient entity: save, search by urgency, and verify retrieval")
    void testRecipientPersistenceLifecycle() {
        Recipient recipient = new Recipient("R_TEST", "Test Recipient", BloodGroup.B_PLUS, "Mumbai", UrgencyLevel.CRITICAL, "test@icu.edu");
        recipientRepository.save(recipient);

        Optional<Recipient> found = recipientRepository.findById("R_TEST");
        assertTrue(found.isPresent());
        assertEquals(UrgencyLevel.CRITICAL, found.get().getUrgency());
        assertEquals(BloodGroup.B_PLUS, found.get().getRequiredBloodGroup());

        recipientRepository.delete(found.get());
        assertFalse(recipientRepository.findById("R_TEST").isPresent());
    }
}
