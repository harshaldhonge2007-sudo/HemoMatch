package com.discrete.blooddonation.dto;

import java.util.List;
import java.util.Map;

public class TraversalResponse {

    private String type; // "BFS" or "DFS"
    private String startNode;
    private List<String> visitOrder;
    private Map<String, Integer> levels; // only applicable for BFS
    private List<Map<String, String>> traversedEdges;
    private int totalVisited;
    private String mathematicalExplanation;

    public TraversalResponse() {
    }

    public TraversalResponse(String type, String startNode, List<String> visitOrder, Map<String, Integer> levels, List<Map<String, String>> traversedEdges, int totalVisited, String mathematicalExplanation) {
        this.type = type;
        this.startNode = startNode;
        this.visitOrder = visitOrder;
        this.levels = levels;
        this.traversedEdges = traversedEdges;
        this.totalVisited = totalVisited;
        this.mathematicalExplanation = mathematicalExplanation;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getStartNode() {
        return startNode;
    }

    public void setStartNode(String startNode) {
        this.startNode = startNode;
    }

    public List<String> getVisitOrder() {
        return visitOrder;
    }

    public void setVisitOrder(List<String> visitOrder) {
        this.visitOrder = visitOrder;
    }

    public Map<String, Integer> getLevels() {
        return levels;
    }

    public void setLevels(Map<String, Integer> levels) {
        this.levels = levels;
    }

    public List<Map<String, String>> getTraversedEdges() {
        return traversedEdges;
    }

    public void setTraversedEdges(List<Map<String, String>> traversedEdges) {
        this.traversedEdges = traversedEdges;
    }

    public int getTotalVisited() {
        return totalVisited;
    }

    public void setTotalVisited(int totalVisited) {
        this.totalVisited = totalVisited;
    }

    public String getMathematicalExplanation() {
        return mathematicalExplanation;
    }

    public void setMathematicalExplanation(String mathematicalExplanation) {
        this.mathematicalExplanation = mathematicalExplanation;
    }
}
