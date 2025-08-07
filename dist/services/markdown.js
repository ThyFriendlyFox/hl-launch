export function checklistToMarkdown(items) {
    const byPhase = new Map();
    for (const item of items) {
        const list = byPhase.get(item.phase) || [];
        list.push(item);
        byPhase.set(item.phase, list);
    }
    const phases = ['prelaunch', 'launch', 'postlaunch'];
    const lines = [];
    for (const phase of phases) {
        const section = byPhase.get(phase);
        if (!section || section.length === 0)
            continue;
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
function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}
