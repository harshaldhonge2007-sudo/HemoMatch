package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.CompatibleDonorDTO;
import com.discrete.blooddonation.dto.RecipientDTO;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.service.RecipientService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recipients")
public class RecipientController {

    private final RecipientService recipientService;

    public RecipientController(RecipientService recipientService) {
        this.recipientService = recipientService;
    }

    @GetMapping
    public ResponseEntity<List<Recipient>> getAllRecipients(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) BloodGroup bloodGroup,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) UrgencyLevel urgency) {
        return ResponseEntity.ok(recipientService.getAllRecipients(query, bloodGroup, city, urgency));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Recipient> getRecipientById(@PathVariable String id) {
        return ResponseEntity.ok(recipientService.getRecipientById(id));
    }

    @PostMapping
    public ResponseEntity<Recipient> createRecipient(@Valid @RequestBody RecipientDTO dto) {
        Recipient created = recipientService.createRecipient(dto);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Recipient> updateRecipient(@PathVariable String id, @Valid @RequestBody RecipientDTO dto) {
        return ResponseEntity.ok(recipientService.updateRecipient(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRecipient(@PathVariable String id) {
        recipientService.deleteRecipient(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/compatible-donors")
    public ResponseEntity<CompatibleDonorDTO> getCompatibleDonors(
            @PathVariable String id,
            @RequestParam(defaultValue = "PREFERRED") LocationMode mode) {
        return ResponseEntity.ok(recipientService.findCompatibleDonors(id, mode));
    }
}
