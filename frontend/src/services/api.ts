import axios from 'axios';
import type { DiagramMeta, DiagramFile, Template, Theme, ConfirmResult } from '../types';

const api = axios.create({ baseURL: '/api' });

export const diagramsApi = {
  list: () => api.get<DiagramMeta[]>('/diagrams').then(r => r.data),
  get: (id: string) => api.get<DiagramFile>(`/diagrams/${id}`).then(r => r.data),
  save: (id: string, xml: string) => api.post('/diagrams', { id, xml }).then(r => r.data),
  delete: (id: string) => api.delete(`/diagrams/${id}`).then(r => r.data),
};

export const templatesApi = {
  list: () => api.get<Template[]>('/templates').then(r => r.data),
  get: (id: string) => api.get<Template>(`/templates/${id}`).then(r => r.data),
  save: (t: Template) => api.post('/templates', t).then(r => r.data),
  delete: (id: string) => api.delete(`/templates/${id}`).then(r => r.data),
};

export const themesApi = {
  list: () => api.get<Theme[]>('/themes').then(r => r.data),
  save: (t: Theme) => api.post('/themes', t).then(r => r.data),
  delete: (name: string) => api.delete(`/themes/${name}`).then(r => r.data),
};

export const aiApi = {
  confirm: (prompt: string) =>
    api.post<ConfirmResult>('/ai/confirm', { prompt }).then(r => r.data),

  generate: (confirmed: ConfirmResult, additionalContext?: string, themeOverride?: string) =>
    api.post<{ xml: string }>('/ai/generate', { confirmed, additionalContext, themeOverride }).then(r => r.data),

  chat: (currentXml: string, message: string, diagramType: string, history: Array<{role: string; content: string}>) =>
    api.post<{ xml: string }>('/ai/chat', { currentXml, message, diagramType, history }).then(r => r.data),

  image: (imageBase64: string, mimeType: string, prompt?: string) =>
    api.post<{ xml: string; confirmResult: ConfirmResult }>('/ai/image', { imageBase64, mimeType, prompt }).then(r => r.data),
};

export const exportApi = {
  toPptx: (pngBase64: string, title: string, exhibitLabel?: string) =>
    api.post('/export/pptx', { pngBase64, title, exhibitLabel }, { responseType: 'blob' }).then(r => r.data),

  toDocx: (pngBase64: string, title: string) =>
    api.post('/export/docx', { pngBase64, title }, { responseType: 'blob' }).then(r => r.data),
};
