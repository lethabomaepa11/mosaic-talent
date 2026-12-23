import type { ProfessionalRole } from "@/lib/careerRoles";

export type DefectState = 0 | 1 | 2 | 3;
export type TestOutcome = 0 | 1 | 2;

export interface DefectDetails {
  affectedWorkItemId: string;
  affectedTitle: string;
  reportedByDeveloperId?: string;
  state: DefectState;
  reproductionSteps: string;
  expectedResult: string;
  actualResult: string;
}

export interface LinkedDefect {
  id: string;
  title: string;
  state: DefectState;
}

export interface AcceptanceTest {
  id: string;
  authorDeveloperId: string;
  title: string;
  steps: string;
  expectedResult: string;
  createdAt: string;
}

export interface TestRun {
  id: string;
  acceptanceTestId?: string | null;
  testerDeveloperId: string;
  testerProfessionalRole?: ProfessionalRole | null;
  progressEntryId: string;
  outcome: TestOutcome;
  isSelfVerification: boolean;
  actualResult: string;
  evidenceUrl?: string;
  executedAtUtc: string;
}

export interface QualityWorkspace {
  version?: string | null;
  canReportDefect: boolean;
  canDefineTest: boolean;
  canRunTests: boolean;
  canMarkReady: boolean;
  canRetest: boolean;
  defect?: DefectDetails | null;
  linkedDefects: LinkedDefect[];
  acceptanceTests: AcceptanceTest[];
  testRuns: TestRun[];
}

export interface QualityRequest { projectId: string; workItemId: string; requestId: string; }
export interface ReportDefect extends QualityRequest { title: string; reproductionSteps: string; expectedResult: string; actualResult: string; }
export interface DefineAcceptanceTest extends QualityRequest { title: string; steps: string; expectedResult: string; }
export interface RecordTestRun extends QualityRequest {
  acceptanceTestId?: string;
  expectedVersion?: string | null;
  outcome: TestOutcome;
  actualResult: string;
  evidenceUrl?: string;
}

export const defectStateLabel = (state?: DefectState | null) =>
  state === 1 ? "Awaiting retest" : state === 2 ? "Retest failed" : state === 3 ? "Verified" : "Reported";
export const testOutcomeLabel = (outcome: TestOutcome) => outcome === 0 ? "Pass" : outcome === 1 ? "Fail" : "Blocked";
