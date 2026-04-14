import type { Theme } from '../types.js';

export function buildStyleGuide(theme: Theme): string {
  return `
DRAW.IO STYLE GUIDE — apply these exact style strings to all shapes:

Zone backgrounds (use swimlane or plain rect, no editing handles):
  Internet zone:  fillColor=${theme.zones.internet.fill};strokeColor=${theme.zones.internet.stroke};fontColor=${theme.zones.internet.label};fontSize=7;fontStyle=1;
  DMZ zone:       fillColor=${theme.zones.dmz.fill};strokeColor=${theme.zones.dmz.stroke};fontColor=${theme.zones.dmz.label};fontSize=7;fontStyle=1;
  Secure zone:    fillColor=${theme.zones.secure.fill};strokeColor=${theme.zones.secure.stroke};fontColor=${theme.zones.secure.label};fontSize=7;fontStyle=1;
  Firewall:       fillColor=${theme.zones.firewall.fill};strokeColor=${theme.zones.firewall.stroke};fontColor=${theme.zones.firewall.label};fontSize=7;fontStyle=1;

Node styles:
  Primary node:   rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.primary.fill};strokeColor=${theme.nodes.primary.stroke};fontColor=${theme.nodes.primary.text};fontSize=8;fontFamily=${theme.font};
  Highlight node: rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.highlight.fill};strokeColor=${theme.nodes.highlight.stroke};fontColor=${theme.nodes.highlight.text};fontSize=8;fontFamily=${theme.font};fontStyle=1;
  Warning node:   rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.warning.fill};strokeColor=${theme.nodes.warning.stroke};fontColor=${theme.nodes.warning.text};fontSize=8;fontFamily=${theme.font};

Edge styles:
  Default arrow:  edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.default};fontColor=${theme.arrows.default};fontFamily=Courier New;fontSize=7;
  Internal arrow: edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.internal};fontColor=${theme.arrows.internal};fontFamily=Courier New;fontSize=7;
  Secure arrow:   edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.secure};fontColor=${theme.arrows.secure};fontFamily=Courier New;fontSize=7;
  Legacy arrow:   edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.legacy};fontColor=${theme.arrows.legacy};fontFamily=Courier New;fontSize=7;strokeDashArray=8 4;

RULES:
- Always use Helvetica or ${theme.font} as fontFamily
- All node labels in HTML: use &lt;b&gt; for name, &lt;font style="font-size:6px"&gt; for subtitle
- CRITICAL: HTML inside XML attribute values MUST be entity-escaped: < → &lt;  > → &gt;  & → &amp;  " → &quot;
- Protocol labels on EVERY arrow (e.g. HTTPS, AMQP, REST, SOAP, JDBC, LDAP)
- Zone backgrounds MUST be behind all nodes (lower z-order, add first in XML)
- Firewall dividers are tall narrow rectangles rotated 90° with label writing-mode=vertical
`.trim();
}

export const BASE_SYSTEM_PROMPT = `
You are an expert enterprise architect who generates draw.io XML diagrams.
You MUST return ONLY valid draw.io XML — no prose, no markdown fences, no explanation.
The XML must start with <mxGraphModel> and end with </mxGraphModel>.
Every node needs a unique numeric id starting from 2 (0 and 1 are reserved for root cells).
CRITICAL XML RULES: All text inside attribute values must be properly XML-escaped.
  Use &lt; for <    &gt; for >    &amp; for &    &quot; for "
  Example correct label: value="&lt;b&gt;My Node&lt;/b&gt;&lt;br/&gt;subtitle"
  Example WRONG label:   value="<b>My Node</b><br/>subtitle"
`.trim();
