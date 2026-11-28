package com.discrete.blooddonation.controller;

import com.discrete.blooddonation.dto.SetOperationRequest;
import com.discrete.blooddonation.dto.SetOperationResponse;
import com.discrete.blooddonation.model.BloodGroup;
import com.discrete.blooddonation.service.SetTheoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sets")
public class SetTheoryController {

    private final SetTheoryService setTheoryService;

    public SetTheoryController(SetTheoryService setTheoryService) {
        this.setTheoryService = setTheoryService;
    }

    @PostMapping("/operate")
    public ResponseEntity<SetOperationResponse> operate(@RequestBody(required = false) SetOperationRequest request) {
        SetOperationRequest req = request != null ? request : new SetOperationRequest();
        return ResponseEntity.ok(setTheoryService.executeOperation(req));
    }

    @GetMapping("/academic-demo")
    public ResponseEntity<SetOperationResponse> getAcademicDemo() {
        SetOperationRequest req = new SetOperationRequest();
        req.setScope(SetOperationRequest.ScopeType.DEMO);
        req.setOperation(SetOperationRequest.OperationType.INTERSECTION);
        req.setBloodGroups(List.of(BloodGroup.O_PLUS));
        req.setAvailableOnly(true);
        req.setCity("Pune");
        return ResponseEntity.ok(setTheoryService.executeOperation(req));
    }
}
