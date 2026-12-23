export interface PlanningQuestion {
  id: string;
  askedByDeveloperId: string;
  question: string;
  answer?: string | null;
  answeredByDeveloperId?: string | null;
  answeredAtUtc?: string | null;
  createdAt: string;
  version: string;
}

export interface PlanningContent {
  title: string;
  requirements: string;
  assumptions?: string;
  domainModel?: string;
  architectureDecisions?: string;
  acceptanceTests: string;
  artifactUrl?: string;
  selfReview: string;
}

export interface PlanningRevision extends PlanningContent {
  id: string;
  planId: string;
  revisionNumber: number;
  previousRevisionId?: string;
  authorDeveloperId: string;
  progressEntryId: string;
  sourceAiMessageId?: string;
  createdAt: string;
}

export interface PlanningWorkspace {
  canContribute: boolean;
  aiBusinessAnalystAvailable?: boolean;
  aiMessages?: PlanningAiMessage[];
  questions: PlanningQuestion[];
  revisions: PlanningRevision[];
}

export interface SubmitPlanningRevision extends PlanningContent {
  projectId: string;
  requestId: string;
  previousRevisionId?: string;
  sourceAiMessageId?: string;
}

export interface PlanningAiMessage {
  id: string;
  question: string;
  reply?: string;
  proposedRequirements?: string;
  proposedAcceptanceTests?: string;
  provider?: string;
  failed: boolean;
  createdAt: string;
}
