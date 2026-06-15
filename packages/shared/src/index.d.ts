export declare enum RiskCategory {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    CRITICAL = "CRITICAL"
}
export declare enum RiskLabelType {
    SCAM = "SCAM",
    HACK = "HACK",
    SANCTIONED = "SANCTIONED",
    MIXER = "MIXER",
    DARKNET = "DARKNET",
    EXCHANGE = "EXCHANGE"
}
export declare enum IngestionJobStatus {
    PENDING = "PENDING",
    RUNNING = "RUNNING",
    COMPLETED = "COMPLETED",
    FAILED = "FAILED"
}
export declare enum AlertSeverity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    CRITICAL = "CRITICAL"
}
export interface RiskFactor {
    name: string;
    score: number;
    maxScore: number;
    description: string;
}
export interface GraphNode {
    id: string;
    address: string;
    riskCategory?: RiskCategory;
    labels?: RiskLabelType[];
    hasProfile?: boolean;
}
export interface GraphEdge {
    id: string;
    source: string;
    target: string;
    txHash: string;
    value: string;
    timestamp: string;
}
export interface GraphResponse {
    nodes: GraphNode[];
    edges: GraphEdge[];
}
export declare function scoreToCategory(score: number): RiskCategory;
export declare function formatFactorName(name: string): string;
export declare function normalizeRiskFactors(factors: RiskFactor[]): RiskFactor[];
