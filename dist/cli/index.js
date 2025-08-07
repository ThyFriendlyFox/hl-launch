#!/usr/bin/env node
import { Command } from 'commander';
import { config } from 'dotenv';
import { initializeDatabase } from '../store/db.js';
import { createLaunch, getLaunchById, listLaunches } from '../store/launches.js';
import { generateAdaptiveChecklist } from '../services/checklist.js';
import { syncLaunchIntegrations } from '../services/sync.js';
import { runMenu } from './menu.js';
import { chat } from '../llm/providers.js';
config();
const program = new Command();
program.name('hl').description('Headless launch-cycle management CLI');
program
    .command('init')
    .description('Initialize local database')
    .action(async () => {
    await initializeDatabase();
    console.log('Database initialized');
});
program
    .command('create')
    .description('Create a new launch')
    .requiredOption('-n, --name <name>')
    .option('-d, --description <description>')
    .option('-t, --type <productType>', 'saas')
    .option('--date <targetDate>')
    .option('--github <org/repo>')
    .option('--slack <channel>')
    .action(async (opts) => {
    await initializeDatabase();
    const launch = createLaunch({
        name: opts.name,
        description: opts.description,
        productType: opts.type,
        targetDate: opts.date,
        integrations: { githubRepo: opts.github, slackChannel: opts.slack },
    });
    const checklist = generateAdaptiveChecklist(launch);
    console.log(JSON.stringify({ launch, checklist }, null, 2));
});
program
    .command('list')
    .description('List launches')
    .action(async () => {
    await initializeDatabase();
    console.log(JSON.stringify(listLaunches(), null, 2));
});
program
    .command('sync')
    .description('Sync a launch to configured integrations')
    .argument('<id>')
    .action(async (id) => {
    await initializeDatabase();
    const launch = getLaunchById(id);
    if (!launch) {
        console.error('Launch not found');
        process.exit(1);
    }
    await syncLaunchIntegrations(launch);
    console.log('Synced');
});
program
    .command('menu')
    .description('Interactive TUI menu')
    .action(async () => {
    await runMenu();
});
program
    .command('assistant')
    .description('Ask the assistant a question')
    .argument('<prompt...>')
    .option('--provider <provider>', 'openai|anthropic|google|openai_compatible')
    .option('--model <model>')
    .option('--baseUrl <url>', 'For openai_compatible only')
    .action(async (prompt, opts) => {
    const text = prompt.join(' ');
    const reply = await chat([
        { role: 'system', content: 'You are a concise, helpful launch management assistant.' },
        { role: 'user', content: text },
    ], {
        provider: opts.provider,
        model: opts.model,
        baseUrl: opts.baseUrl,
    });
    console.log(reply);
});
program.parseAsync(process.argv);
