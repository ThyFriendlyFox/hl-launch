import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { initializeDatabase } from '../store/db.js';
import { createLaunch, listLaunches, getLaunchById } from '../store/launches.js';
import { generateAdaptiveChecklist } from '../services/checklist.js';
import { listChecklistForLaunch, updateChecklistItemStatus } from '../store/checklist.js';
import { syncLaunchIntegrations } from '../services/sync.js';
export async function runMenu() {
    await initializeDatabase();
    // eslint-disable-next-line no-constant-condition
    while (true) {
        const { action } = await inquirer.prompt([
            {
                type: 'list',
                name: 'action',
                message: 'What would you like to do?',
                choices: [
                    { name: 'Create launch', value: 'create' },
                    { name: 'List launches', value: 'list' },
                    { name: 'View launch', value: 'view' },
                    { name: 'Update checklist item', value: 'update' },
                    { name: 'Sync launch to integrations', value: 'sync' },
                    { name: 'Exit', value: 'exit' },
                ],
            },
        ]);
        if (action === 'exit')
            break;
        if (action === 'create') {
            const answers = await inquirer.prompt([
                { name: 'name', message: 'Launch name:', validate: (v) => (!!v ? true : 'Required') },
                { name: 'description', message: 'Description (optional):' },
                {
                    type: 'list',
                    name: 'productType',
                    message: 'Product type:',
                    choices: ['saas', 'mobile', 'hardware', 'api', 'content'],
                    default: 'saas',
                },
                { name: 'targetDate', message: 'Target date (ISO 8601, optional):' },
                { name: 'githubRepo', message: 'GitHub repo (org/repo, optional):' },
                { name: 'slackChannel', message: 'Slack channel (name or ID, optional):' },
            ]);
            const spinner = ora('Creating launch...').start();
            const launch = createLaunch({
                name: answers.name,
                description: answers.description || undefined,
                productType: answers.productType,
                targetDate: answers.targetDate || undefined,
                integrations: { githubRepo: answers.githubRepo || undefined, slackChannel: answers.slackChannel || undefined },
            });
            generateAdaptiveChecklist(launch);
            spinner.succeed('Launch created');
            console.log(chalk.green(`ID: ${launch.id}`));
            continue;
        }
        if (action === 'list') {
            const launches = listLaunches();
            if (launches.length === 0)
                console.log(chalk.yellow('No launches'));
            for (const l of launches) {
                console.log(`${chalk.cyan(l.id)}  ${chalk.bold(l.name)}  [${l.productType}]  ${l.createdAt}`);
            }
            continue;
        }
        if (action === 'view') {
            const launches = listLaunches();
            if (launches.length === 0) {
                console.log(chalk.yellow('No launches'));
                continue;
            }
            const { id } = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'id',
                    message: 'Select launch:',
                    choices: launches.map((l) => ({ name: `${l.name} (${l.id.slice(0, 8)})`, value: l.id })),
                },
            ]);
            const launch = getLaunchById(id);
            const items = listChecklistForLaunch(id);
            console.log(chalk.bold(`\n${launch.name}`));
            if (launch.description)
                console.log(launch.description);
            console.log(`Type: ${launch.productType}`);
            console.log('Checklist:');
            for (const i of items) {
                const status = i.status === 'done' ? chalk.green('✓') : i.status === 'blocked' ? chalk.red('×') : chalk.gray('•');
                console.log(`  ${status} [${i.phase}] ${i.title}${i.required ? '' : ' (optional)'} ${i.integration ? chalk.gray(`{${i.integration}}`) : ''}`);
            }
            console.log('');
            continue;
        }
        if (action === 'update') {
            const launches = listLaunches();
            if (launches.length === 0) {
                console.log(chalk.yellow('No launches'));
                continue;
            }
            const { id } = await inquirer.prompt([
                { type: 'list', name: 'id', message: 'Select launch:', choices: launches.map((l) => ({ name: l.name, value: l.id })) },
            ]);
            const items = listChecklistForLaunch(id);
            if (items.length === 0) {
                console.log(chalk.yellow('No checklist items'));
                continue;
            }
            const { itemId, status } = await inquirer.prompt([
                { type: 'list', name: 'itemId', message: 'Select item:', choices: items.map((i) => ({ name: `[${i.phase}] ${i.title}`, value: i.id })) },
                { type: 'list', name: 'status', message: 'New status:', choices: ['todo', 'in_progress', 'done', 'blocked'] },
            ]);
            const spinner = ora('Updating...').start();
            updateChecklistItemStatus(itemId, status);
            spinner.succeed('Updated');
            continue;
        }
        if (action === 'sync') {
            const launches = listLaunches();
            if (launches.length === 0) {
                console.log(chalk.yellow('No launches'));
                continue;
            }
            const { id } = await inquirer.prompt([
                { type: 'list', name: 'id', message: 'Select launch:', choices: launches.map((l) => ({ name: l.name, value: l.id })) },
            ]);
            const launch = getLaunchById(id);
            const spinner = ora('Syncing integrations...').start();
            try {
                await syncLaunchIntegrations(launch);
                spinner.succeed('Synced');
            }
            catch (e) {
                spinner.fail('Sync failed');
                console.error(e?.message || e);
            }
            continue;
        }
    }
}
