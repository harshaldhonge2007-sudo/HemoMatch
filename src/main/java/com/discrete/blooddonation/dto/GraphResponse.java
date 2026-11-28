package com.discrete.blooddonation.dto;

import java.util.List;
import java.util.Map;

public class GraphResponse {

    public static class Node {
        private String id;
        private String label;
        private String group; // "donor" or "recipient"
        private String bloodGroup;
        private String city;
        private String extra; // availability or urgency

        public Node() {
        }

        public Node(String id, String label, String group, String bloodGroup, String city, String extra) {
            this.id = id;
            this.label = label;
            this.group = group;
            this.bloodGroup = bloodGroup;
            this.city = city;
            this.extra = extra;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public String getGroup() {
            return group;
        }

        public void setGroup(String group) {
            this.group = group;
        }

        public String getBloodGroup() {
            return bloodGroup;
        }

        public void setBloodGroup(String bloodGroup) {
            this.bloodGroup = bloodGroup;
        }

        public String getCity() {
            return city;
        }

        public void setCity(String city) {
            this.city = city;
        }

        public String getExtra() {
            return extra;
        }

        public void setExtra(String extra) {
            this.extra = extra;
        }
    }

    public static class Edge {
        private String id;
        private String from; // donorId
        private String to;   // recipientId
        private String label;
        private boolean compatible;
        private boolean available;
        private boolean sameCity;
        private double distanceKm;

        public Edge() {
        }

        public Edge(String id, String from, String to, String label, boolean compatible, boolean available, boolean sameCity) {
            this(id, from, to, label, compatible, available, sameCity, 0.0);
        }

        public Edge(String id, String from, String to, String label, boolean compatible, boolean available, boolean sameCity, double distanceKm) {
            this.id = id;
            this.from = from;
            this.to = to;
            this.label = label;
            this.compatible = compatible;
            this.available = available;
            this.sameCity = sameCity;
            this.distanceKm = distanceKm;
        }

        public String getId() {
            return id;
        }

        public void setId(String id) {
            this.id = id;
        }

        public String getFrom() {
            return from;
        }

        public void setFrom(String from) {
            this.from = from;
        }

        public String getTo() {
            return to;
        }

        public void setTo(String to) {
            this.to = to;
        }

        public String getLabel() {
            return label;
        }

        public void setLabel(String label) {
            this.label = label;
        }

        public boolean isCompatible() {
            return compatible;
        }

        public void setCompatible(boolean compatible) {
            this.compatible = compatible;
        }

        public boolean isAvailable() {
            return available;
        }

        public void setAvailable(boolean available) {
            this.available = available;
        }

        public boolean isSameCity() {
            return sameCity;
        }

        public void setSameCity(boolean sameCity) {
            this.sameCity = sameCity;
        }

        public double getDistanceKm() {
            return distanceKm;
        }

        public void setDistanceKm(double distanceKm) {
            this.distanceKm = distanceKm;
        }
    }

    private List<Node> nodes;
    private List<Edge> edges;
    private Map<String, List<String>> adjacencyList;
    private List<String> matrixNodeOrder;
    private int[][] adjacencyMatrix;
    private int totalDonors;
    private int totalRecipients;
    private int totalEdges;
    private String mode;

    public GraphResponse() {
    }

    public List<Node> getNodes() {
        return nodes;
    }

    public void setNodes(List<Node> nodes) {
        this.nodes = nodes;
    }

    public List<Edge> getEdges() {
        return edges;
    }

    public void setEdges(List<Edge> edges) {
        this.edges = edges;
    }

    public Map<String, List<String>> getAdjacencyList() {
        return adjacencyList;
    }

    public void setAdjacencyList(Map<String, List<String>> adjacencyList) {
        this.adjacencyList = adjacencyList;
    }

    public List<String> getMatrixNodeOrder() {
        return matrixNodeOrder;
    }

    public void setMatrixNodeOrder(List<String> matrixNodeOrder) {
        this.matrixNodeOrder = matrixNodeOrder;
    }

    public int[][] getAdjacencyMatrix() {
        return adjacencyMatrix;
    }

    public void setAdjacencyMatrix(int[][] adjacencyMatrix) {
        this.adjacencyMatrix = adjacencyMatrix;
    }

    public int getTotalDonors() {
        return totalDonors;
    }

    public void setTotalDonors(int totalDonors) {
        this.totalDonors = totalDonors;
    }

    public int getTotalRecipients() {
        return totalRecipients;
    }

    public void setTotalRecipients(int totalRecipients) {
        this.totalRecipients = totalRecipients;
    }

    public int getTotalEdges() {
        return totalEdges;
    }

    public void setTotalEdges(int totalEdges) {
        this.totalEdges = totalEdges;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }
}
