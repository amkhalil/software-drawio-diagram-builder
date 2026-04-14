import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/services/openai.js', () => ({
  chatComplete: vi.fn(),
}));
vi.mock('../src/services/storage.js', () => ({
  StorageService: vi.fn().mockImplementation(() => ({
    read: vi.fn().mockResolvedValue(JSON.stringify({
      name: 'Default',
      zones: {
        internet: { fill: '#fff', stroke: '#ccc', label: '#666' },
        dmz: { fill: '#fff', stroke: '#fc0', label: '#900' },
        secure: { fill: '#ebf', stroke: '#9be', label: '#1b6' },
        firewall: { fill: '#fdf', stroke: '#e8a', label: '#8b1' }
      },
      nodes: {
        primary: { fill: '#fff', stroke: '#1b2', text: '#1b2' },
        highlight: { fill: '#1b2', stroke: '#1b2', text: '#fff' },
        warning: { fill: '#ff8', stroke: '#c86', text: '#783' }
      },
      arrows: { default: '#1b2', internal: '#c86', secure: '#1b3', legacy: '#8b1' },
      font: 'Helvetica'
    })),
  })),
}));

import { AiService } from '../src/services/ai.service.js';
import { chatComplete } from '../src/services/openai.js';

const mockChat = vi.mocked(chatComplete);

describe('AiService.confirm', () => {
  it('returns parsed ConfirmResult', async () => {
    mockChat.mockResolvedValueOnce(JSON.stringify({
      diagramType: 'dmz', templateId: 'dmz', cloudPlatform: 'azure',
      theme: 'default', entities: { zone_dmz: ['WAF', 'Proxy'] },
      summary: ['DMZ architecture', '2 DMZ nodes'],
    }));
    const svc = new AiService('../themes');
    const result = await svc.confirm('generate a DMZ with WAF and Proxy');
    expect(result.diagramType).toBe('dmz');
    expect(result.entities.zone_dmz).toContain('WAF');
  });
});

describe('AiService.validateXml', () => {
  it('accepts valid mxGraphModel XML', () => {
    const svc = new AiService('../themes');
    expect(() => svc.validateXml('<mxGraphModel><root><mxCell id="0"/></root></mxGraphModel>')).not.toThrow();
  });

  it('rejects XML missing mxGraphModel root', () => {
    const svc = new AiService('../themes');
    expect(() => svc.validateXml('<div>not a diagram</div>')).toThrow();
  });
});
