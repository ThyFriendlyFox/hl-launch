import { upsertChecklistItems } from '../store/checklist.js';
import { randomUUID } from 'crypto';
const baseRules = [
    (launch) => [
        item(launch, 'Define launch goals and success metrics', 'prelaunch'),
        item(launch, 'Create go-to-market brief', 'prelaunch'),
        item(launch, 'Launch day war-room channel live', 'launch', true, 'slack'),
        item(launch, 'Retrospective and postmortem', 'postlaunch'),
    ],
];
const productTypeRules = {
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
function item(launch, title, phase, required = true, integration) {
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
export function generateAdaptiveChecklist(launch) {
    const rules = [...baseRules, ...(productTypeRules[launch.productType] || [])];
    const items = rules.flatMap((r) => r(launch));
    upsertChecklistItems(items);
    return items;
}
