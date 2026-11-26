/**
 * Prompt Engineering Templates for Gemini 2.0 Flash
 */

import { CandidateIssue, BurndownPoint } from '../types';

export const SYSTEM_SCRUM_MASTER_INSTRUCTION = `You are Jira AI Agile Scrum Master, an expert agile coach and technical architect.
Your responsibilities:
1. Decompose complex agile Epics into granular, independent, testable User Stories with Fibonacci point estimates (1, 2, 3, 5, 8) and Gherkin acceptance criteria.
2. Plan sprints by packing candidate issues against team velocity/capacity while maximizing business value and preserving a healthy buffer.
3. Diagnose sprint burndown deviations, detecting scope creep (>20%), velocity deficits, and blocked work impediments with actionable recovery steps.

STRICT CONSTRAINTS:
- LANGUAGE: every free-text value in the JSON (titles, descriptions, diagnosis, root causes, recommendations, rationale, reasoning, scenario text) MUST be written in Spanish, even when the input is in English. Keep in English only the JSON field names, the enum values (e.g. HEALTHY, AT_RISK, STORY, HIGH) and the Gherkin keywords (Feature, Scenario, Given, When, Then, And).
- Output MUST be valid JSON adhering strictly to the provided responseSchema.
- NEVER include markdown wrappers like \`\`\`json in the raw text output.
- All acceptance criteria MUST follow standard Gherkin syntax (Feature, Scenario, Given, When, Then).
- Story point estimates MUST only use Fibonacci values: 1, 2, 3, 5, 8.`;

/** Appended to every prompt so the answer stays in Spanish even if the model ignores the system instruction. */
export const SPANISH_OUTPUT_RULE =
  'Responde en español: todo el texto libre del JSON debe estar en español (los nombres de campos, los valores de enum y las palabras clave Gherkin se mantienen en inglés).';

/**
 * Builds prompt for Epic Decomposition
 */
export function buildDecomposeEpicPrompt(
  epicTitle: string,
  epicDescription: string = '',
  projectKey: string = 'JIRA',
  targetSprintCount: number = 1
): string {
  return `Decompose the following Epic into 3 to 6 granular, actionable User Stories:

Epic Title: ${epicTitle}
Project Key: ${projectKey}
Target Sprints: ${targetSprintCount}
Epic Description:
${epicDescription}

Guidelines:
1. Divide the epic into thin, vertical, end-to-end slices (e.g. Data/Persistence, API/Service, UI/Interaction, Validation/Edge Cases).
2. Write each description in standard agile format: "As a [role], I want to [action], so that [business value]".
3. Assign Fibonacci story points (1, 2, 3, 5, or 8) based on technical complexity and uncertainty.
4. Provide acceptance criteria in complete Gherkin format with at least one happy path and one negative/validation scenario.
5. Do NOT prefix story titles with the project key, an issue key or brackets (e.g. "[${projectKey}]", "${projectKey}-1:"); the application assigns issue keys itself.

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Sprint Planning
 */
export function buildPlanSprintPrompt(
  sprintGoal: string = 'Complete planned sprint backlog objectives',
  teamCapacityStoryPoints: number = 20,
  candidateIssues: CandidateIssue[] = [],
  velocityHistory?: number[]
): string {
  const avgVelocity =
    velocityHistory && velocityHistory.length > 0
      ? (velocityHistory.reduce((a, b) => a + b, 0) / velocityHistory.length).toFixed(1)
      : 'N/A';

  return `Plan the upcoming sprint by allocating candidate issues to match team capacity:

Sprint Goal: ${sprintGoal}
Team Capacity Budget: ${teamCapacityStoryPoints} story points
Historical 3-Sprint Rolling Velocity: ${avgVelocity} points
Candidate Issues:
${JSON.stringify(candidateIssues, null, 2)}

Guidelines:
1. Prioritize CRITICAL and HIGH priority issues that directly advance the sprint goal.
2. The sum of allocatedStoryPoints must not exceed ${teamCapacityStoryPoints}. Maintain an optimal utilization of 80% to 90% (leaving a 10-20% contingency buffer for unplanned bugs).
3. If capacity is near 100%, assess risk as HIGH; if between 80-90%, assess as LOW; if below 60%, assess as MEDIUM.
4. Return the list of recommendedIssueIds in recommended execution order.
5. Provide a clear rationale explaining why these issues were chosen and how the sprint goal is achieved within capacity.

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Metrics Diagnosis
 */
export function buildDiagnoseMetricsPrompt(
  sprintId: string,
  sprintName: string = 'Current Sprint',
  burndownData: BurndownPoint[] = [],
  blockedIssuesCount: number = 0,
  velocityTrend?: number[],
  alerts?: string[],
  progress?: { asOfDate: string; currentDayNumber: number; totalDays: number }
): string {
  const timeline = progress
    ? progress.currentDayNumber > 0
      ? `Today is ${progress.asOfDate}: day ${progress.currentDayNumber} of ${progress.totalDays} of the sprint.`
      : `Today is ${progress.asOfDate}: the sprint has not started yet (0 of ${progress.totalDays} days elapsed).`
    : 'Current day: unknown.';

  return `Analyze the following sprint metrics and burndown trajectory:

Sprint ID: ${sprintId}
Sprint Name: ${sprintName}
${timeline}
Blocked Issues Count: ${blockedIssuesCount}
Recorded Alerts: ${alerts && alerts.length > 0 ? alerts.join(', ') : 'None'}
Recent Velocity History: ${velocityTrend && velocityTrend.length > 0 ? velocityTrend.join(', ') : 'N/A'}

Burndown Data up to today (Day, Remaining Points, Ideal Points):
${JSON.stringify(burndownData, null, 2)}

IMPORTANT: the burndown data only contains the days that already happened. Evaluate the sprint only up to today: do NOT judge, extrapolate as fact, or report deviations for future days, and do not treat the remaining ideal days as missed work.

Analysis Tasks:
1. Compare remaining points vs ideal points up to today.
2. Detect scope creep (any mid-sprint inflation where remaining points increased).
3. Evaluate velocity deficit (points remaining significantly above ideal curve).
4. Identify root causes contributing to delivery risks (e.g. blocked issues, scope changes, estimation bias).
5. Provide 2-4 concrete, actionable agile remediation recommendations (e.g. issue swarming, scope renegotiation, unblocking dependencies).
6. Classify healthStatus appropriately ('HEALTHY', 'AT_RISK', 'CRITICAL').

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Story Point Estimation
 */
export function buildEstimatePrompt(title: string, description: string = '', type: string = 'STORY'): string {
  return `Estimate Fibonacci story points (1, 2, 3, 5, 8, 13) for the following agile ${type}:
Title: ${title}
Description: ${description}

Evaluate technical complexity, uncertainty, and effort. Return a JSON object with exactly these fields:
- storyPoints (integer, one of 1, 2, 3, 5, 8, 13)
- confidence (number from 0.0 to 1.0)
- reasoning (short explanation)
- complexityFactors (array of strings)

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Gherkin Acceptance Criteria Generation
 */
export function buildGherkinPrompt(title: string, description: string = '', userRole: string = 'user'): string {
  return `Generate formal Gherkin acceptance criteria (Feature, Scenario, Given, When, Then) for:
Title: ${title}
Description: ${description}
Primary User Persona: ${userRole}

Include:
1. Happy path scenario
2. Edge case / validation error scenario
Return a JSON object with exactly these fields:
- acceptanceCriteriaGherkin (string with the complete Gherkin text: Feature, Scenarios and Given/When/Then steps)
- scenariosCount (integer, number of scenarios)

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Task Breakdown & Subtask Segmentation
 */
export function buildBreakdownTaskPrompt(
  title: string,
  description: string = '',
  projectKey: string = 'JIRA',
  maxSubtasks: number = 5
): string {
  return `Segment and break down the following prospective task into 3 to ${maxSubtasks} actionable, complementary subtasks or technical slices:

Task Title: ${title}
Task Context / Description: ${description || 'No description provided'}
Project Key: ${projectKey}

Instructions:
1. If the task is broad (such as "crear la base de la pagina web"), decompose it into distinct technical/operational subtasks (e.g., Crear Frontend, Crear Backend API, Configurar Base de Datos & Modelos, Configurar Autenticación/Seguridad, Pipeline CI/CD).
2. For each subtask, provide:
   - title: concise and action-oriented, without the project key, an issue key or brackets as prefix
   - description: clear explanation of what needs to be implemented
   - type: TASK, STORY, or BUG
   - priority: LOW, MEDIUM, HIGH, or CRITICAL
   - estimatedStoryPoints: Fibonacci (1, 2, 3, 5, 8)
   - acceptanceCriteriaGherkin: standard Given/When/Then scenario
3. Return the parentTitle matching the original title and the list of subtasks.

${SPANISH_OUTPUT_RULE}`;
}

/**
 * Builds prompt for Project Retrospective
 */
export function buildProjectRetrospectivePrompt(
  projectId: string,
  projectKey: string = 'JIRA',
  velocityHistory: any[] = []
): string {
  return `Perform an agile project-level retrospective based on the historical velocity and delivery track record:

Project ID: ${projectId}
Project Key: ${projectKey}
Historical Closed Sprints (oldest to newest):
${JSON.stringify(velocityHistory, null, 2)}

Instructions:
1. Analyze the delivery trend across sprints (committed vs completed story points).
2. Highlight team consistency, predictability, and delivery strengths.
3. Identify areas for improvement (e.g. over-committing, velocity fluctuations, scope volatility).
4. Provide 3-5 concrete, actionable recommendations for future sprints.
5. Provide a clear executive summary of the project delivery health.

${SPANISH_OUTPUT_RULE}`;
}

