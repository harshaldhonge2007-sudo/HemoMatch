package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.DonorDTO;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.service.DonorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/donors")
public class DonorController {

    private final DonorService donorService;

    public DonorController(DonorService donorService) {
        this.donorService = donorService;
    }

    @GetMapping
    public ResponseEntity<List<Donor>> getAllDonors(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) BloodGroup bloodGroup,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Boolean available) {
        return ResponseEntity.ok(donorService.getAllDonors(query, bloodGroup, city, available));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Donor> getDonorById(@PathVariable String id) {
        return ResponseEntity.ok(donorService.getDonorById(id));
    }

    @PostMapping
    public ResponseEntity<Donor> createDonor(@Valid @RequestBody DonorDTO dto) {
        Donor created = donorService.createDonor(dto);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Donor> updateDonor(@PathVariable String id, @Valid @RequestBody DonorDTO dto) {
        return ResponseEntity.ok(donorService.updateDonor(id, dto));
    }

    @PatchMapping("/{id}/availability")
    public ResponseEntity<Donor> updateAvailability(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, Boolean> body,
            @RequestParam(required = false) Boolean available) {
        boolean isAvailable = true;
        if (body != null && body.containsKey("available")) {
            isAvailable = body.get("available");
        } else if (available != null) {
            isAvailable = available;
        }
        return ResponseEntity.ok(donorService.updateAvailability(id, isAvailable));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDonor(@PathVariable String id) {
        donorService.deleteDonor(id);
        return ResponseEntity.noContent().build();
    }
}
