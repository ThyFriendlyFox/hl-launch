import { Launch } from '../store/launches.js';
import { ChecklistItem, upsertChecklistItems } from '../store/checklist.js';
import { randomUUID } from 'crypto';

type Rule = (launch: Launch) => ChecklistItem[];

const baseRules: Rule[] = [
  (launch) => [
    item(launch, 'Define launch goals and success metrics', 'prelaunch'),
    item(launch, 'Create go-to-market brief', 'prelaunch'),
    item(launch, 'Launch day war-room channel live', 'launch', true, 'slack'),
    item(launch, 'Retrospective and postmortem', 'postlaunch'),
  ],
];

const productTypeRules: Record<Launch['productType'], Rule[]> = {
  saas: [
    (l) => [
      item(l, 'Prepare rollout strategy and feature flags', 'prelaunch', true, 'github'),
      item(l, 'Monitor error rate and latency SLOs', 'launch', true),
      item(l, 'Finalize billing and subscription flows', 'prelaunch', true),
    ],
  ],
  mobile: [
    (l) => [
      item(l, 'App Store/Play Store listing and screenshots', 'prelaunch', true),
      item(l, 'Prepare phased rollout/track crashes', 'launch', true),
    ],
  ],
  hardware: [
    (l) => [item(l, 'Supply chain readiness and QA sign-off', 'prelaunch', true)],
  ],
  api: [
    (l) => [
      item(l, 'Publish versioned OpenAPI spec', 'prelaunch', true, 'github'),
      item(l, 'SDKs updated and released', 'launch', true, 'github'),
    ],
  ],
  content: [
    (l) => [item(l, 'Editorial calendar and SEO checks', 'prelaunch', true)],
  ],
};

function item(
  launch: Launch,
  title: string,
  phase: ChecklistItem['phase'],
  required = true,
  integration?: string
): ChecklistItem {
  return {
    id: randomUUID(),
    launchId: launch.id,
    title,
    phase,
    required,
    integration,
    status: 'todo',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function generateAdaptiveChecklist(launch: Launch): ChecklistItem[] {
  const rules: Rule[] = [...baseRules, ...(productTypeRules[launch.productType] || [])];
  const items = rules.flatMap((r) => r(launch));
  upsertChecklistItems(items);
  return items;
}


