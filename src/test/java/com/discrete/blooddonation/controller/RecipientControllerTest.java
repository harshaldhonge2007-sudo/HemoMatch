package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.CompatibleDonorDTO;
import com.discrete.blooddonation.dto.RecipientDTO;
import com.discrete.blooddonation.exception.DuplicateResourceException;
import com.discrete.blooddonation.exception.GlobalExceptionHandler;
import com.discrete.blooddonation.exception.ResourceNotFoundException;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.Recipient;
import com.discrete.blooddonation.model.UrgencyLevel;
import com.discrete.blooddonation.service.RecipientService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Collections;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@DisplayName("Recipient Controller Tests - REST validation, 409 Conflict, 404 Not Found, Compatible Donors")
class RecipientControllerTest {

    private MockMvc mockMvc;
    private ObjectMapper objectMapper;
    private RecipientService recipientService;

    @BeforeEach
    void setUp() {
        recipientService = mock(RecipientService.class);
        RecipientController controller = new RecipientController(recipientService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        objectMapper = new ObjectMapper();
        objectMapper.findAndRegisterModules();
    }

    @Test
    @DisplayName("POST /api/recipients creates recipient successfully (201 Created)")
    void testCreateRecipientSuccess() throws Exception {
        RecipientDTO dto = new RecipientDTO("R999", "Test Recipient", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");
        Recipient created = new Recipient("R999", "Test Recipient", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");

        when(recipientService.createRecipient(any(RecipientDTO.class))).thenReturn(created);

        mockMvc.perform(post("/api/recipients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.recipientId").value("R999"))
                .andExpect(jsonPath("$.requiredBloodGroup").value("AB+"))
                .andExpect(jsonPath("$.urgency").value("HIGH"));
    }

    @Test
    @DisplayName("POST /api/recipients duplicate ID returns HTTP 409 Conflict")
    void testCreateRecipientDuplicate_409() throws Exception {
        RecipientDTO dto = new RecipientDTO("R101", "Duplicate Recipient", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");

        when(recipientService.createRecipient(any(RecipientDTO.class)))
                .thenThrow(new DuplicateResourceException("Recipient with ID 'R101' already exists."));

        mockMvc.perform(post("/api/recipients")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"));
    }

    @Test
    @DisplayName("GET /api/recipients/{id} with missing ID returns HTTP 404")
    void testGetRecipientNotFound_404() throws Exception {
        when(recipientService.getRecipientById("R_MISSING"))
                .thenThrow(new ResourceNotFoundException("Recipient with ID 'R_MISSING' was not found."));

        mockMvc.perform(get("/api/recipients/R_MISSING"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("GET /api/recipients/{id}/compatible-donors returns match details")
    void testGetCompatibleDonorsEndpoint() throws Exception {
        Recipient r = new Recipient("R101", "Arjun", BloodGroup.AB_PLUS, "Pune", UrgencyLevel.HIGH, "hosp@test.edu");
        CompatibleDonorDTO dto = new CompatibleDonorDTO(r, LocationMode.PREFERRED, Collections.emptyList(), 5, 4, "Set note");

        when(recipientService.findCompatibleDonors(eq("R101"), eq(LocationMode.PREFERRED))).thenReturn(dto);

        mockMvc.perform(get("/api/recipients/R101/compatible-donors?mode=PREFERRED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipient.recipientId").value("R101"))
                .andExpect(jsonPath("$.totalCompatible").value(5))
                .andExpect(jsonPath("$.totalEligible").value(4));
    }
}
