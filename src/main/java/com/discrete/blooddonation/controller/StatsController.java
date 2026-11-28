package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.GraphResponse;
import com.discrete.blooddonation.dto.StatsResponse;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.service.DonorService;
import com.discrete.blooddonation.service.GraphService;
import com.discrete.blooddonation.service.RecipientService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final DonorService donorService;
    private final RecipientService recipientService;
    private final GraphService graphService;

    public StatsController(DonorService donorService,
                           RecipientService recipientService,
                           GraphService graphService) {
        this.donorService = donorService;
        this.recipientService = recipientService;
        this.graphService = graphService;
    }

    @GetMapping
    public ResponseEntity<StatsResponse> getStats() {
        long totalDonors = donorService.countTotalDonors();
        long availableDonors = donorService.countAvailableDonors();
        long totalRecipients = recipientService.countTotalRecipients();

        GraphResponse graph = graphService.buildGraph(LocationMode.PREFERRED);
        long eligibleEdges = graph.getTotalEdges();

        return ResponseEntity.ok(new StatsResponse(totalDonors, availableDonors, totalRecipients, eligibleEdges));
    }
}
