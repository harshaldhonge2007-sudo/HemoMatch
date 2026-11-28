package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.DonorDTO;
import com.discrete.blooddonation.exception.DuplicateResourceException;
import com.discrete.blooddonation.exception.GlobalExceptionHandler;
import com.discrete.blooddonation.exception.ResourceNotFoundException;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.Donor;
import com.discrete.blooddonation.service.DonorService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DisplayName("Donor Controller Tests - Validation, Duplicate 409, Not Found 404, and CRUD")
class DonorControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;
    private DonorService donorService;

    @BeforeEach
    void setUp() {
        donorService = mock(DonorService.class);
        DonorController controller = new DonorController(donorService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules();
    }

    @Test
    @DisplayName("POST /api/donors creates donor successfully (201 Created)")
    void testCreateDonorSuccess() throws Exception {
        DonorDTO dto = new DonorDTO("D999", "Test Donor", BloodGroup.O_PLUS, "Pune", true, "+91-99999-00000", LocalDate.now());
        Donor created = new Donor("D999", "Test Donor", BloodGroup.O_PLUS, "Pune", true, "+91-99999-00000", LocalDate.now());

        when(donorService.createDonor(any(DonorDTO.class))).thenReturn(created);

        mockMvc.perform(post("/api/donors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.donorId").value("D999"))
                .andExpect(jsonPath("$.name").value("Test Donor"))
                .andExpect(jsonPath("$.bloodGroup").value("O+"));
    }

    @Test
    @DisplayName("POST /api/donors with existing ID returns HTTP 409 Conflict")
    void testCreateDonorDuplicateId_409() throws Exception {
        DonorDTO dto = new DonorDTO("D101", "Duplicate Donor", BloodGroup.O_PLUS, "Pune", true, "+91-99999-00000", LocalDate.now());

        when(donorService.createDonor(any(DonorDTO.class)))
                .thenThrow(new DuplicateResourceException("Donor with ID 'D101' already exists."));

        mockMvc.perform(post("/api/donors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("Donor with ID 'D101' already exists."));
    }

    @Test
    @DisplayName("POST /api/donors with invalid blank fields returns HTTP 400 Bad Request")
    void testCreateDonorValidationFailure_400() throws Exception {
        DonorDTO invalidDto = new DonorDTO("", "", null, "", true, "", null);

        mockMvc.perform(post("/api/donors")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Input validation failed"));
    }

    @Test
    @DisplayName("GET /api/donors/{id} with non-existent ID returns HTTP 404 Not Found")
    void testGetDonorNotFound_404() throws Exception {
        when(donorService.getDonorById("D_MISSING"))
                .thenThrow(new ResourceNotFoundException("Donor with ID 'D_MISSING' was not found."));

        mockMvc.perform(get("/api/donors/D_MISSING"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"));
    }

    @Test
    @DisplayName("PATCH /api/donors/{id}/availability toggles availability flag")
    void testPatchAvailability() throws Exception {
        Donor updated = new Donor("D101", "Aditya", BloodGroup.O_PLUS, "Pune", false, "+91-98201", LocalDate.now());

        when(donorService.updateAvailability(eq("D101"), eq(false))).thenReturn(updated);

        mockMvc.perform(patch("/api/donors/D101/availability")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"available\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));
    }
}
