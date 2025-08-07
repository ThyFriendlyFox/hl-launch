import { z } from 'zod';
import { createLaunch, getLaunchById, listLaunches } from '../../store/launches.js';
import { generateAdaptiveChecklist } from '../../services/checklist.js';
import { syncLaunchIntegrations } from '../../services/sync.js';
import { updateChecklistItemStatus, listChecklistForLaunch } from '../../store/checklist.js';
export async function launchRoutes(app) {
    app.get('/health', async () => ({ ok: true }));
    app.get('/launches', async () => {
        return listLaunches();
    });
    app.get('/launches/:id', async (req) => {
        const params = z.object({ id: z.string().uuid() }).parse(req.params);
        const launch = getLaunchById(params.id);
        if (!launch)
            return { error: 'not_found' };
        const checklist = listChecklistForLaunch(launch.id);
        return { launch, checklist };
    });
    app.post('/launches', async (req) => {
        const body = z.object({
            name: z.string().min(2),
            description: z.string().optional(),
            productType: z.enum(['saas', 'mobile', 'hardware', 'api', 'content']).default('saas'),
            targetDate: z.string().datetime().optional(),
            integrations: z.object({
                githubRepo: z.string().optional(),
                slackChannel: z.string().optional(),
            }).default({})
        }).parse(req.body);
        const launch = createLaunch(body);
        const checklist = generateAdaptiveChecklist(launch);
        return { launch, checklist };
    });
    app.post('/launches/:id/sync', async (req) => {
        const params = z.object({ id: z.string().uuid() }).parse(req.params);
        const launch = getLaunchById(params.id);
        if (!launch)
            return { error: 'not_found' };
        await syncLaunchIntegrations(launch);
        return { ok: true };
    });
    app.post('/checklist/:id/status', async (req) => {
        const params = z.object({ id: z.string().uuid() }).parse(req.params);
        const body = z.object({ status: z.enum(['todo', 'in_progress', 'done', 'blocked']) }).parse(req.body);
        const updated = updateChecklistItemStatus(params.id, body.status);
        if (!updated)
            return { error: 'not_found' };
        return updated;
    });
}
