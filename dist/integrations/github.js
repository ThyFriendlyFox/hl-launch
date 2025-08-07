import { Octokit } from '@octokit/rest';
export function getOctokit() {
    const token = process.env.GITHUB_TOKEN;
    if (!token)
        throw new Error('GITHUB_TOKEN is not set');
    return new Octokit({ auth: token });
}
export async function ensureRepoExists(repoFullName) {
    const [owner, repo] = repoFullName.split('/');
    const octokit = getOctokit();
    try {
        await octokit.repos.get({ owner, repo });
        return true;
    }
    catch (e) {
        return false;
    }
}
export async function createTrackingIssue(repoFullName, title, body) {
    const [owner, repo] = repoFullName.split('/');
    const octokit = getOctokit();
    const result = await octokit.issues.create({ owner, repo, title, body });
    return { number: result.data.number, url: result.data.html_url };
}
