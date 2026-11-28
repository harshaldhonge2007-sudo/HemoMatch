package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.GraphResponse;
import com.discrete.blooddonation.dto.TraversalResponse;
import com.discrete.blooddonation.model.LocationMode;
import com.discrete.blooddonation.service.GraphService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/graph")
public class GraphController {

    private final GraphService graphService;

    public GraphController(GraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping
    public ResponseEntity<GraphResponse> getGraph(
            @RequestParam(defaultValue = "PREFERRED") LocationMode mode,
            @RequestParam(required = false) Double maxKm) {
        return ResponseEntity.ok(graphService.buildGraph(mode, maxKm));
    }

    @GetMapping("/traverse")
    public ResponseEntity<TraversalResponse> traverse(
            @RequestParam(defaultValue = "BFS") String type,
            @RequestParam String start,
            @RequestParam(defaultValue = "PREFERRED") LocationMode mode,
            @RequestParam(required = false) Double maxKm) {

        if ("DFS".equalsIgnoreCase(type)) {
            return ResponseEntity.ok(graphService.traverseDFS(start.trim(), mode, maxKm));
        } else {
            return ResponseEntity.ok(graphService.traverseBFS(start.trim(), mode, maxKm));
        }
    }
}
