export interface DiagramMeta { id: string; name: string; updatedAt: string; }
export interface DiagramFile extends DiagramMeta { xml: string; }
export interface Template {
  id: string; name: string; description: string;
  category: string; builtIn: boolean; defaultTheme: string;
}
export interface Theme {
  name: string;
  zones: Record<string, { fill: string; stroke: string; label: string }>;
  nodes: Record<string, { fill: string; stroke: string; text: string }>;
  arrows: Record<string, string>;
  font: string;
}
export interface ConfirmResult {
  diagramType: string; templateId: string;
  cloudPlatform: string; theme: string;
  entities: Record<string, string[]>;
  summary: string[];
}
export interface ChatMessage {
  role: 'user' | 'assistant' | 'confirm';
  content: string;
  confirmResult?: ConfirmResult;
  xml?: string;
}
export interface Tab { id: string; name: string; xml: string; dirty: boolean; }
