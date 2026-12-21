export interface PerformanceDimension {
  code: string;
  name: string;
  description: string;
}

export interface PerformanceRubric {
  role: number;
  version: string;
  dimensions: PerformanceDimension[];
}

export interface PerformanceScore {
  dimensionCode: string;
  score: number;
  evidenceIds: string[];
}

export interface PerformanceReview {
  id: string;
  projectId: string;
  reviewerDeveloperId: string;
  revieweeDeveloperId: string;
  professionalRole: number;
  rubricVersion: string;
  version: string;
  scores: PerformanceScore[];
  feedback: string;
  revieweeResponse?: string;
  isDisputed: boolean;
  reviewedAtUtc: string;
  respondedAtUtc?: string;
}

export interface PerformanceDimensionResult {
  code: string;
  name: string;
  score: number | null;
  reviewCount: number;
  disputedReviewCount: number;
}

export interface PerformanceRating {
  finalRating: number | null;
  dimensions: PerformanceDimensionResult[];
}

export interface PerformanceWorkspace {
  canReview: boolean;
  rubrics: PerformanceRubric[];
  reviews: PerformanceReview[];
  myRating?: PerformanceRating;
}

export interface SubmitPerformanceReview {
  projectId: string;
  revieweeDeveloperId: string;
  rubricVersion: string;
  expectedVersion?: string;
  scores: PerformanceScore[];
  feedback: string;
}

export interface RespondPerformanceReview {
  reviewId: string;
  expectedVersion: string;
  response: string;
  requestCorrection: boolean;
}

export interface ReadinessEvidence {
  id: string;
  title: string;
  summary: string;
  evidenceUrl: string;
}

export interface ReadinessProject {
  projectId: string;
  title: string;
  professionalRole?: 1 | 2 | 3 | null;
  rubricVersion?: string;
  rating?: PerformanceRating | null;
  evidence: ReadinessEvidence[];
  receivedReviews: PerformanceReview[];
}

export interface IndustryReadinessReport {
  generatedAtUtc: string;
  rewardPoints: number;
  level: number;
  careerStage: string;
  projects: ReadinessProject[];
}
