import { ChecklistItem } from '../store/checklist.js';

export function checklistToMarkdown(items: ChecklistItem[]): string {
  const byPhase = new Map<string, ChecklistItem[]>();
  for (const item of items) {
    const list = byPhase.get(item.phase) || [];
    list.push(item);
    byPhase.set(item.phase, list);
  }
  const phases: Array<ChecklistItem['phase']> = ['prelaunch', 'launch', 'postlaunch'];
  const lines: string[] = [];
  for (const phase of phases) {
    const section = byPhase.get(phase);
    if (!section || section.length === 0) continue;
    lines.push(`# ${capitalize(phase)}\n`);
    for (const i of section) {
      const checkbox = i.status === 'done' ? 'x' : ' ';
      const req = i.required ? '' : ' (optional)';
      lines.push(`- [${checkbox}] ${i.title}${req}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}


