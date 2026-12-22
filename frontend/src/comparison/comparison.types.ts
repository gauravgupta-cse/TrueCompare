import type {
  ProductDetails,
  ProductSpecification,
  ProductEvidenceTier,
} from "../product/product.types";

// ----------------------------------------
// Comparison priorities
// ----------------------------------------

export type ComparisonPriority =
  | "EVERYDAY"
  | "GAMING"
  | "CAMERA"
  | "BATTERY"
  | "VALUE";

export interface PriorityOption {
  id: ComparisonPriority;
  label: string;
  description: string;
}

export const COMPARISON_PRIORITIES: PriorityOption[] = [
  {
    id: "EVERYDAY",
    label: "Everyday use",
    description: "Balanced everyday experience",
  },
  {
    id: "GAMING",
    label: "Gaming",
    description: "Performance and gaming experience",
  },
  {
    id: "CAMERA",
    label: "Camera",
    description: "Photography and video quality",
  },
  {
    id: "BATTERY",
    label: "Battery",
    description: "Battery life and charging",
  },
  {
    id: "VALUE",
    label: "Value for money",
    description: "Overall benefits relative to cost",
  },
];

// ----------------------------------------
// Comparison status
// ----------------------------------------

export type ComparisonStatus =
  | "EMPTY"
  | "INCOMPLETE"
  | "READY"
  | "INCOMPATIBLE";

export type ComparisonSlot = "LEFT" | "RIGHT";

export type ComparisonCompatibility =
  | "COMPATIBLE"
  | "UNKNOWN"
  | "INCOMPATIBLE";

// ----------------------------------------
// Product selection
// ----------------------------------------

export interface ComparisonSelection {
  left: ProductDetails | null;
  right: ProductDetails | null;
}

// ----------------------------------------
// Specification comparison
// ----------------------------------------

export type ComparisonValueStatus =
  | "AVAILABLE"
  | "MISSING";

export interface ComparisonCell {
  value: ProductSpecification["value"] | null;
  unit: string | null;
  evidenceTier: ProductEvidenceTier;
  status: ComparisonValueStatus;
  specificationId: string | null;
}

export type ComparisonRowStatus =
  | "MATCHING"
  | "DIFFERENT"
  | "INCOMPLETE"
  | "NOT_COMPARABLE";

export interface ComparisonRow {
  id: string;
  label: string;
  group: string;
  left: ComparisonCell;
  right: ComparisonCell;
  status: ComparisonRowStatus;
}

export interface ComparisonGroup {
  id: string;
  label: string;
  rows: ComparisonRow[];
}

// ----------------------------------------
// Evidence coverage
// ----------------------------------------

export interface ComparisonEvidenceCoverage {
  totalSpecifications: number;
  verifiedSpecifications: number;
  singleSourceSpecifications: number;
  conflictingSpecifications: number;
  unverifiedSpecifications: number;
  coveragePercentage: number | null;
}

// ----------------------------------------
// Comparison verdict
// ----------------------------------------

export type ComparisonVerdictStatus =
  | "NOT_EVALUATED"
  | "INSUFFICIENT_EVIDENCE"
  | "EVALUATED";

export type ComparisonWinner =
  | "LEFT"
  | "RIGHT"
  | "TIE"
  | null;

export interface ComparisonVerdict {
  status: ComparisonVerdictStatus;
  winner: ComparisonWinner;
  leftScore: number | null;
  rightScore: number | null;
  summary: string;
  reasons: string[];
  limitations: string[];
}

// ----------------------------------------
// Bias intelligence
// ----------------------------------------

export type BiasAnalysisStatus =
  | "NOT_EVALUATED"
  | "INSUFFICIENT_EVIDENCE"
  | "EVALUATED";

export interface ComparisonBiasAnalysis {
  status: BiasAnalysisStatus;
  summary: string;
  sponsorshipDisclosures: string[];
  sourceLimitations: string[];
  scoreImpact: number | null;
}

// ----------------------------------------
// AI assistant
// ----------------------------------------

export type ComparisonAIStatus =
  | "IDLE"
  | "LOADING"
  | "ANSWERED"
  | "UNAVAILABLE"
  | "ERROR";

export type ComparisonAIConfidence =
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "NOT_EVALUATED";

export interface ComparisonAICitation {
  evidenceId: string;
  sourceName: string;
  sourceUrl: string | null;
  exactQuote: string;
}

export interface ComparisonAIAnswer {
  answer: string;
  citations: ComparisonAICitation[];
  confidence: ComparisonAIConfidence;
  missingInformation: string[];
}

export interface ComparisonAIMessage {
  id: string;
  question: string;
  status: ComparisonAIStatus;
  response: ComparisonAIAnswer | null;
  error: string | null;
  createdAt: string;
}

// ----------------------------------------
// Complete comparison workspace
// ----------------------------------------

export interface ComparisonWorkspaceState {
  selection: ComparisonSelection;
  priority: ComparisonPriority;
  status: ComparisonStatus;
  compatibility: ComparisonCompatibility;
  aiPanelOpen: boolean;
}

// ----------------------------------------
// Default state factories
// ----------------------------------------

export function createInitialComparisonState():
  ComparisonWorkspaceState {
  return {
    selection: {
      left: null,
      right: null,
    },
    priority: "EVERYDAY",
    status: "EMPTY",
    compatibility: "UNKNOWN",
    aiPanelOpen: true,
  };
}

export function createUnevaluatedVerdict():
  ComparisonVerdict {
  return {
    status: "NOT_EVALUATED",
    winner: null,
    leftScore: null,
    rightScore: null,
    summary: "Comparison has not been evaluated.",
    reasons: [],
    limitations: [
      "Verified and comparable product evidence is required.",
    ],
  };
}

export function createUnevaluatedBiasAnalysis():
  ComparisonBiasAnalysis {
  return {
    status: "NOT_EVALUATED",
    summary: "Bias analysis has not been evaluated.",
    sponsorshipDisclosures: [],
    sourceLimitations: [
      "Source independence and sponsorship information are required.",
    ],
    scoreImpact: null,
  };
}

export function createMissingComparisonCell():
  ComparisonCell {
  return {
    value: null,
    unit: null,
    evidenceTier: "UNVERIFIED",
    status: "MISSING",
    specificationId: null,
  };
}

// ----------------------------------------
// Product compatibility
// ----------------------------------------

export function getComparisonCompatibility(
  selection: ComparisonSelection
): ComparisonCompatibility {
  const { left, right } = selection;

  if (!left || !right) {
    return "UNKNOWN";
  }

  if (left.id === right.id) {
    return "INCOMPATIBLE";
  }

  if (left.isSample !== right.isSample) {
    return "INCOMPATIBLE";
  }

  const leftCategory =
    left.category?.trim().toLowerCase();

  const rightCategory =
    right.category?.trim().toLowerCase();

  if (!leftCategory || !rightCategory) {
    return "UNKNOWN";
  }

  return leftCategory === rightCategory
    ? "COMPATIBLE"
    : "INCOMPATIBLE";
}

export function getComparisonStatus(
  selection: ComparisonSelection
): ComparisonStatus {
  const { left, right } = selection;

  if (!left && !right) {
    return "EMPTY";
  }

  if (!left || !right) {
    return "INCOMPLETE";
  }

  const compatibility =
    getComparisonCompatibility(selection);

  if (compatibility === "INCOMPATIBLE") {
    return "INCOMPATIBLE";
  }

  // READY means both products are selected.
  // It does not authorize scoring or a verdict.
  return "READY";
}