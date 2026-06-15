"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertSeverity = exports.IngestionJobStatus = exports.RiskLabelType = exports.RiskCategory = void 0;
exports.scoreToCategory = scoreToCategory;
exports.formatFactorName = formatFactorName;
exports.normalizeRiskFactors = normalizeRiskFactors;
var RiskCategory;
(function (RiskCategory) {
    RiskCategory["LOW"] = "LOW";
    RiskCategory["MEDIUM"] = "MEDIUM";
    RiskCategory["HIGH"] = "HIGH";
    RiskCategory["CRITICAL"] = "CRITICAL";
})(RiskCategory || (exports.RiskCategory = RiskCategory = {}));
var RiskLabelType;
(function (RiskLabelType) {
    RiskLabelType["SCAM"] = "SCAM";
    RiskLabelType["HACK"] = "HACK";
    RiskLabelType["SANCTIONED"] = "SANCTIONED";
    RiskLabelType["MIXER"] = "MIXER";
    RiskLabelType["DARKNET"] = "DARKNET";
    RiskLabelType["EXCHANGE"] = "EXCHANGE";
})(RiskLabelType || (exports.RiskLabelType = RiskLabelType = {}));
var IngestionJobStatus;
(function (IngestionJobStatus) {
    IngestionJobStatus["PENDING"] = "PENDING";
    IngestionJobStatus["RUNNING"] = "RUNNING";
    IngestionJobStatus["COMPLETED"] = "COMPLETED";
    IngestionJobStatus["FAILED"] = "FAILED";
})(IngestionJobStatus || (exports.IngestionJobStatus = IngestionJobStatus = {}));
var AlertSeverity;
(function (AlertSeverity) {
    AlertSeverity["LOW"] = "LOW";
    AlertSeverity["MEDIUM"] = "MEDIUM";
    AlertSeverity["HIGH"] = "HIGH";
    AlertSeverity["CRITICAL"] = "CRITICAL";
})(AlertSeverity || (exports.AlertSeverity = AlertSeverity = {}));
function scoreToCategory(score) {
    if (score >= 75)
        return RiskCategory.CRITICAL;
    if (score >= 50)
        return RiskCategory.HIGH;
    if (score >= 25)
        return RiskCategory.MEDIUM;
    return RiskCategory.LOW;
}
const FACTOR_DISPLAY_NAMES = {
    largeVolume: 'Large Volume',
    riskyCounterparty: 'Risky Counterparty',
    walletAge: 'Wallet Age',
    rapidMovement: 'Rapid Movement',
    counterpartyCount: 'Counterparty Count',
    proximityToRisk: 'Proximity to Risk',
};
function formatFactorName(name) {
    if (FACTOR_DISPLAY_NAMES[name])
        return FACTOR_DISPLAY_NAMES[name];
    if (/^[a-z][a-zA-Z0-9]*$/.test(name) && /[A-Z]/.test(name)) {
        return name
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, (s) => s.toUpperCase())
            .trim();
    }
    return name;
}
function normalizeRiskFactors(factors) {
    return factors.map((f) => ({ ...f, name: formatFactorName(f.name) }));
}
//# sourceMappingURL=index.js.map