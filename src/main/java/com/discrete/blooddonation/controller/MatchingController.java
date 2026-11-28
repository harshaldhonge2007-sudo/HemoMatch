package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.service.MatchingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matching")
public class MatchingController {

    private final MatchingService matchingService;

    public MatchingController(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @GetMapping
    public ResponseEntity<MatchingResponse> getMatching(
            @RequestParam(defaultValue = "PREFERRED") LocationMode mode,
            @RequestParam(defaultValue = "true") boolean orderByUrgency,
            @RequestParam(required = false) Double maxKm) {
        return ResponseEntity.ok(matchingService.computeMaximumMatching(mode, orderByUrgency, null, maxKm));
    }

    @PostMapping
    public ResponseEntity<MatchingResponse> computeMatchingWithSubset(
            @RequestBody(required = false) Map<String, Object> body) {
        LocationMode mode = LocationMode.PREFERRED;
        boolean orderByUrgency = true;
        List<String> recipientIds = null;
        Double maxKm = null;

        if (body != null) {
            if (body.containsKey("mode") && body.get("mode") != null) {
                mode = LocationMode.valueOf(body.get("mode").toString().toUpperCase());
            }
            if (body.containsKey("orderByUrgency") && body.get("orderByUrgency") != null) {
                orderByUrgency = Boolean.parseBoolean(body.get("orderByUrgency").toString());
            }
            if (body.containsKey("recipientIds") && body.get("recipientIds") instanceof List) {
                @SuppressWarnings("unchecked")
                List<String> rList = (List<String>) body.get("recipientIds");
                recipientIds = rList;
            }
            if (body.containsKey("maxKm") && body.get("maxKm") != null) {
                maxKm = Double.parseDouble(body.get("maxKm").toString());
            }
        }

        return ResponseEntity.ok(matchingService.computeMaximumMatching(mode, orderByUrgency, recipientIds, maxKm));
    }
}
