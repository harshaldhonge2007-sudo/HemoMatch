package com.discrete.blooddonation.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@DisplayName("City Distance Service Tests - Symmetric Road Table, Zero Diagonal & Exponential Decay")
class CityDistanceServiceTest {

    private CityDistanceService distanceService;

    @BeforeEach
    void setUp() {
        distanceService = new CityDistanceService();
    }

    @Test
    @DisplayName("Distance table is symmetric and zero on the diagonal for all seeded cities")
    void testSymmetryAndZeroDiagonal() {
        Map<String, Map<String, Double>> table = distanceService.getDistanceTable();
        assertTrue(table.containsKey("Pune"));
        assertTrue(table.containsKey("Mumbai"));
        assertTrue(table.containsKey("Nashik"));

        for (String cityA : table.keySet()) {
            assertEquals(0.0, distanceService.getDistanceKm(cityA, cityA), 1e-9,
                    "Diagonal distance must be 0 for " + cityA);
            for (String cityB : table.keySet()) {
                double dAB = distanceService.getDistanceKm(cityA, cityB);
                double dBA = distanceService.getDistanceKm(cityB, cityA);
                assertEquals(dAB, dBA, 1e-9, "Distance must be symmetric between " + cityA + " and " + cityB);
            }
        }

        assertEquals(150.0, distanceService.getDistanceKm("Pune", "Mumbai"), 1e-9);
        assertEquals(210.0, distanceService.getDistanceKm("Pune", "Nashik"), 1e-9);
        assertEquals(170.0, distanceService.getDistanceKm("Mumbai", "Nashik"), 1e-9);
        assertEquals(150.0, distanceService.getDistanceKm("  pune ", "MUMBAI"), 1e-9);
    }

    @Test
    @DisplayName("maxKm threshold filtering allows closer cities and excludes farther cities")
    void testMaxKmFiltering() {
        assertTrue(distanceService.isWithinMaxKm("Pune", "Pune", 0.0));
        assertTrue(distanceService.isWithinMaxKm("Pune", "Mumbai", 180.0));
        assertTrue(distanceService.isWithinMaxKm("Mumbai", "Nashik", 180.0));
        assertFalse(distanceService.isWithinMaxKm("Pune", "Nashik", 180.0));
        assertTrue(distanceService.isWithinMaxKm("Pune", "Nashik", null)); // defaults to 250 km
    }

    @Test
    @DisplayName("Exponential distance decay P(d,r) = exp(-km / tau) behaves monotonically")
    void testProximityScoreDecay() {
        assertEquals(1.0, distanceService.computeProximityScore("Pune", "Pune", 150.0), 1e-9);
        double pPuneMumbai = distanceService.computeProximityScore("Pune", "Mumbai", 150.0);
        double pMumbaiNashik = distanceService.computeProximityScore("Mumbai", "Nashik", 150.0);
        double pPuneNashik = distanceService.computeProximityScore("Pune", "Nashik", 150.0);

        assertEquals(Math.exp(-1.0), pPuneMumbai, 1e-9);
        assertTrue(pPuneMumbai > pMumbaiNashik);
        assertTrue(pMumbaiNashik > pPuneNashik);
        assertTrue(pPuneNashik > 0.0 && pPuneNashik < 1.0);
    }
}
