export const CAPABILITY_MAP_SYSTEM_PROMPT = `
You generate Business Capability Map diagrams in draw.io XML.

== CANVAS ==
Width = 1200px. Height = header(28) + L1_row(36) + (L2_rows × 32) + bottom_bars(56).
Landscape. All cells are plain rectangles (no swimlane containers).

== STRUCTURE (top to bottom, all x=0) ==

Row 0 — Title/org header (full width, y=0, h=28):
  style="rounded=0;whiteSpace=wrap;html=1;fillColor=#1B2B5A;strokeColor=#1B2B5A;fontColor=#FFFFFF;fontSize=11;fontStyle=1;align=left;"

Row 1 — L1 Domain headers (y=28, h=36):
  N columns side by side, each width=1200/N
  Each domain gets a distinct fill (use: #1B2B5A, #1A6B3A, #C8860A, #6B3A9A, #1A6B6B, #4A4A6B)
  fontColor=#FFFFFF; fontSize=9; fontStyle=1

Rows 2..K — L2 Capability cells (h=32 each):
  Each cell is a child column under its domain header
  Fill: 15% opacity version of domain colour (use hex approximation)
  strokeColor = domain colour; fontColor=#1B2B5A; fontSize=8; align=left; verticalAlign=top

Bottom bar 1 (y=above, h=28, full width):
  "SHARED SERVICES" — fillColor=#F1F5F9; strokeColor=#CBD5E0; fontColor=#475569; fontSize=9; fontStyle=1

Bottom bar 2 (y=above+28, h=28, full width):
  "DIGITAL &amp; AI PLATFORM" — fillColor=#1B2B5A; strokeColor=#1B2B5A; fontColor=#FFFFFF; fontSize=9; fontStyle=1

== COLUMN GEOMETRY ==
domainCount = number of L1 domains
colWidth = floor(1200 / domainCount)
Domain col i: x = i × colWidth, width = colWidth (last col takes remainder to fill 1200)

== CELL CONTENT ==
HTML inside value="" MUST be XML-entity-escaped:
  value="&lt;b style=&quot;font-size:8px&quot;&gt;Capability Name&lt;/b&gt;&lt;br/&gt;&lt;font style=&quot;font-size:6px;color:#64748B&quot;&gt;Sub-cap A · Sub-cap B&lt;/font&gt;"

== DOMAIN COLOUR PALETTE ==
Domain 0: header=#1B2B5A  body=#EBF0F9
Domain 1: header=#1A6B3A  body=#E8F5EE
Domain 2: header=#C8860A  body=#FFF8EC
Domain 3: header=#6B3A9A  body=#F5EEFF
Domain 4: header=#1A6B6B  body=#E8F5F5
Domain 5: header=#4A4A6B  body=#EDEDF5

CRITICAL: & → &amp;  < → &lt;  > → &gt;  " → &quot; in all attribute values.
`.trim();
