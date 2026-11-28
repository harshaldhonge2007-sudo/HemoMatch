package com.discrete.blooddonation.dto;

import java.util.List;

public class BenchmarkResponse {

    public static class BenchmarkPoint {
        private int size;
        private int totalVertices;
        private int totalEdges;
        private int matchingSize;
        private long kuhnOperations;
        private long hopcroftKarpOperations;
        private double kuhnElapsedMs;
        private double hopcroftKarpElapsedMs;

        public BenchmarkPoint() {
        }

        public BenchmarkPoint(int size,
                              int totalVertices,
                              int totalEdges,
                              int matchingSize,
                              long kuhnOperations,
                              long hopcroftKarpOperations,
                              double kuhnElapsedMs,
                              double hopcroftKarpElapsedMs) {
            this.size = size;
            this.totalVertices = totalVertices;
            this.totalEdges = totalEdges;
            this.matchingSize = matchingSize;
            this.kuhnOperations = kuhnOperations;
            this.hopcroftKarpOperations = hopcroftKarpOperations;
            this.kuhnElapsedMs = kuhnElapsedMs;
            this.hopcroftKarpElapsedMs = hopcroftKarpElapsedMs;
        }

        public int getSize() {
            return size;
        }

        public void setSize(int size) {
            this.size = size;
        }

        public int getTotalVertices() {
            return totalVertices;
        }

        public void setTotalVertices(int totalVertices) {
            this.totalVertices = totalVertices;
        }

        public int getTotalEdges() {
            return totalEdges;
        }

        public void setTotalEdges(int totalEdges) {
            this.totalEdges = totalEdges;
        }

        public int getMatchingSize() {
            return matchingSize;
        }

        public void setMatchingSize(int matchingSize) {
            this.matchingSize = matchingSize;
        }

        public long getKuhnOperations() {
            return kuhnOperations;
        }

        public void setKuhnOperations(long kuhnOperations) {
            this.kuhnOperations = kuhnOperations;
        }

        public long getHopcroftKarpOperations() {
            return hopcroftKarpOperations;
        }

        public void setHopcroftKarpOperations(long hopcroftKarpOperations) {
            this.hopcroftKarpOperations = hopcroftKarpOperations;
        }

        public double getKuhnElapsedMs() {
            return kuhnElapsedMs;
        }

        public void setKuhnElapsedMs(double kuhnElapsedMs) {
            this.kuhnElapsedMs = kuhnElapsedMs;
        }

        public double getHopcroftKarpElapsedMs() {
            return hopcroftKarpElapsedMs;
        }

        public void setHopcroftKarpElapsedMs(double hopcroftKarpElapsedMs) {
            this.hopcroftKarpElapsedMs = hopcroftKarpElapsedMs;
        }
    }

    private long seed;
    private String note;
    private List<BenchmarkPoint> results;

    public BenchmarkResponse() {
    }

    public BenchmarkResponse(long seed, String note, List<BenchmarkPoint> results) {
        this.seed = seed;
        this.note = note;
        this.results = results;
    }

    public long getSeed() {
        return seed;
    }

    public void setSeed(long seed) {
        this.seed = seed;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public List<BenchmarkPoint> getResults() {
        return results;
    }

    public void setResults(List<BenchmarkPoint> results) {
        this.results = results;
    }
}
