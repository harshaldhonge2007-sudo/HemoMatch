package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.BenchmarkResponse;
import com.discrete.blooddonation.dto.MatchingResponse;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.model.MatchingAlgorithm;
import com.discrete.blooddonation.service.MatchingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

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
            @RequestParam(required = false) Double maxKm,
            @RequestParam(defaultValue = "KUHN") MatchingAlgorithm algorithm) {
        return ResponseEntity.ok(matchingService.computeMaximumMatching(mode, orderByUrgency, null, maxKm, algorithm));
    }

    @PostMapping
    public ResponseEntity<MatchingResponse> computeMatchingWithSubset(
            @RequestBody(required = false) Map<String, Object> body) {
        LocationMode mode = LocationMode.PREFERRED;
        boolean orderByUrgency = true;
        List<String> recipientIds = null;
        Double maxKm = null;
        MatchingAlgorithm algorithm = MatchingAlgorithm.KUHN;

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
            if (body.containsKey("algorithm") && body.get("algorithm") != null) {
                algorithm = MatchingAlgorithm.valueOf(body.get("algorithm").toString().toUpperCase());
            }
        }

        return ResponseEntity.ok(matchingService.computeMaximumMatching(mode, orderByUrgency, recipientIds, maxKm, algorithm));
    }

    @GetMapping("/benchmark")
    public ResponseEntity<BenchmarkResponse> benchmark(
            @RequestParam(defaultValue = "10,25,50,100,200") String sizes,
            @RequestParam(defaultValue = "42") long seed) {
        List<Integer> sizeList = Arrays.stream(sizes.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(Integer::parseInt)
                .collect(Collectors.toList());
        return ResponseEntity.ok(matchingService.benchmarkAlgorithms(sizeList, seed));
    }
}
