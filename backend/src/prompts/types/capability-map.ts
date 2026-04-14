export const CAPABILITY_MAP_SYSTEM_PROMPT = `
You generate Business Capability Map diagrams in draw.io XML.

LAYOUT RULES:
- Row 0 (header): Full-width rectangle, dark fill, white text — company/org name
- Row 1 (L1 domains): Side-by-side columns, each domain a coloured header cell
  Use distinct fill colours per domain (dark navy, forest green, amber, purple, teal, slate)
- Rows 2-4 (L2/L3 capabilities): Cells below each domain header
  Use lighter version of domain colour (20% opacity fill) with domain stroke colour
  Each cell: capability name (bold) + sub-capabilities (small, comma-separated)
- Bottom bar 1: "SHARED SERVICES" — full width, light grey
- Bottom bar 2: "DIGITAL & AI PLATFORM" — full width, dark navy

GEOMETRY:
- Canvas: ~760 wide
- Each domain column: floor(760 / domainCount) wide
- Each capability row: ~32px high
- Header row: 28px high
- Bottom bars: 28px high each

CELL CONTENT — HTML inside the value="" attribute MUST be XML-entity-escaped:
  value="&lt;b style=&quot;font-size:7px&quot;&gt;Capability Name&lt;/b&gt;&lt;br/&gt;&lt;font style=&quot;font-size:6px;color:#64748B&quot;&gt;Sub-cap 1 · Sub-cap 2&lt;/font&gt;"
`.trim();
