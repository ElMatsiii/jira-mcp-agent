import request from 'supertest';
import { createServer } from '../../src/server';
import { GeminiService } from '../../src/services/gemini-service';

describe('POST /agent/project-retrospective', () => {
  it('generates a project retrospective with summary, strengths and recommendations', async () => {
    const aiService = new GeminiService({ forceOffline: true });
    const { app } = createServer(aiService);

    const res = await request(app)
      .post('/agent/project-retrospective')
      .send({
        projectId: 'proj-retro-1',
        projectKey: 'PROJ',
        velocityHistory: [
          {
            sprintId: 'sp-1',
            sprintName: 'Sprint 1',
            committedStoryPoints: 20,
            completedStoryPoints: 18,
            completedDate: '2026-11-01T00:00:00Z',
          },
          {
            sprintId: 'sp-2',
            sprintName: 'Sprint 2',
            committedStoryPoints: 25,
            completedStoryPoints: 24,
            completedDate: '2026-11-15T00:00:00Z',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.headers['x-ai-engine']).toBe('offline-heuristic');
    expect(res.body.projectId).toBe('proj-retro-1');
    expect(res.body.summary).toBeDefined();
    expect(res.body.strengths.length).toBeGreaterThan(0);
    expect(res.body.areasForImprovement.length).toBeGreaterThan(0);
    expect(res.body.actionableRecommendations.length).toBeGreaterThan(0);
  });

  it('handles empty velocity history gracefully', async () => {
    const aiService = new GeminiService({ forceOffline: true });
    const { app } = createServer(aiService);

    const res = await request(app)
      .post('/agent/project-retrospective')
      .send({
        projectId: 'proj-retro-empty',
        velocityHistory: [],
      });

    expect(res.status).toBe(200);
    expect(res.body.projectId).toBe('proj-retro-empty');
    expect(res.body.summary).toContain('aún no registra');
    expect(res.body.actionableRecommendations.length).toBeGreaterThan(0);
  });

  it('returns 400 when request body is empty', async () => {
    const aiService = new GeminiService({ forceOffline: true });
    const { app } = createServer(aiService);

    const res = await request(app)
      .post('/agent/project-retrospective')
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('cannot be empty');
  });

  it('returns 422 when projectId is missing', async () => {
    const aiService = new GeminiService({ forceOffline: true });
    const { app } = createServer(aiService);

    const res = await request(app)
      .post('/agent/project-retrospective')
      .send({ projectKey: 'PROJ' });

    expect(res.status).toBe(422);
    expect(res.body.error).toContain('projectId is required');
  });
});
