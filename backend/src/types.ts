export interface DiagramFile {
  id: string;        // filename without extension
  name: string;
  updatedAt: string; // ISO date string
  xml: string;       // draw.io XML content
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  builtIn: boolean;
  exampleXml: string;
  systemPromptFragment: string;
  defaultTheme: string;
}

export interface Theme {
  name: string;
  zones: {
    internet:  ZoneToken;
    dmz:       ZoneToken;
    secure:    ZoneToken;
    firewall:  ZoneToken;
  };
  nodes: {
    primary:   NodeToken;
    highlight: NodeToken;
    warning:   NodeToken;
  };
  arrows: {
    default:  string;
    internal: string;
    secure:   string;
    legacy:   string;
  };
  font: string;
}

interface ZoneToken { fill: string; stroke: string; label: string; }
interface NodeToken { fill: string; stroke: string; text: string; }

export interface ConfirmResult {
  diagramType: string;
  templateId: string;
  entities: Record<string, string[]>;
  cloudPlatform: string;
  theme: string;
  summary: string[];
}

export interface GenerateRequest {
  confirmed: ConfirmResult;
  additionalContext?: string;
  themeOverride?: string;
}

export interface ChatRequest {
  currentXml: string;
  message: string;
  diagramType: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ImageRequest {
  imageBase64: string;
  mimeType: string;
  prompt?: string;
}
