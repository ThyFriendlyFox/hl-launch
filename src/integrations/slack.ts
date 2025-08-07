import { WebClient } from '@slack/web-api';

function getClient(): WebClient {
  const token = process.env.SLACK_TOKEN;
  if (!token) throw new Error('SLACK_TOKEN is not set');
  return new WebClient(token);
}

export async function ensureChannel(channelNameOrId: string): Promise<string> {
  const client = getClient();
  // If it starts with C, assume channel ID
  if (/^C[A-Z0-9]+$/.test(channelNameOrId)) return channelNameOrId;
  const name = channelNameOrId.replace(/^#/, '');
  const list = await client.conversations.list({ limit: 1000 });
  const existing = list.channels?.find((c: any) => (c?.name as string) === name);
  if (existing?.id) return existing.id;
  const created = await client.conversations.create({ name });
  if (!created.channel?.id) throw new Error('Failed to create Slack channel');
  return created.channel.id;
}

export async function postMessage(channel: string, text: string) {
  const client = getClient();
  const channelId = await ensureChannel(channel);
  await client.chat.postMessage({ channel: channelId, text });
  return channelId;
}


