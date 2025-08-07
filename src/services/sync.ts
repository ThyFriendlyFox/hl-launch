import { Launch } from '../store/launches.js';
import { listChecklistForLaunch } from '../store/checklist.js';
import { postMessage } from '../integrations/slack.js';
import { checklistToMarkdown } from './markdown.js';
import { createTrackingIssue, ensureRepoExists } from '../integrations/github.js';

export async function syncLaunchIntegrations(launch: Launch) {
  const items = listChecklistForLaunch(launch.id);
  const markdown = checklistToMarkdown(items);

  const tasks: Promise<unknown>[] = [];

  if (launch.integrations.slackChannel && process.env.SLACK_TOKEN) {
    const text = `Launch: ${launch.name}\n${launch.description || ''}\n\nChecklist:\n${items
      .map((i) => `• ${i.title} [${i.phase}]${i.required ? '' : ' (optional)'}`)
      .join('\n')}`;
    tasks.push(postMessage(launch.integrations.slackChannel, text));
  }

  if (launch.integrations.githubRepo && process.env.GITHUB_TOKEN) {
    tasks.push(
      (async () => {
        const exists = await ensureRepoExists(launch.integrations.githubRepo!);
        if (!exists) return;
        const title = `Launch Checklist: ${launch.name}`;
        await createTrackingIssue(launch.integrations.githubRepo!, title, markdown);
      })()
    );
  }

  await Promise.all(tasks);
}


