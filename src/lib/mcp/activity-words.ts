// The Activity list's words and areas (C622), kept apart from activity.ts so the browser bundle never loads the route
// catalogue (and the route handlers behind it).

// The words for each tool, by key in en.ts / hi.ts.
export const TOOL_WORD = {
  context: 'mcp.activity.tool.context',
  list: 'mcp.activity.tool.list',
  find: 'mcp.activity.tool.find',
  read: 'mcp.activity.tool.read',
  status: 'mcp.activity.tool.status',
  write_routes: 'mcp.activity.tool.writeRoutes',
  school_draft_change: 'mcp.activity.tool.draft',
  school_change_status: 'mcp.activity.tool.status',
} as const;
export type ActivityTool = keyof typeof TOOL_WORD;
export const toolWord = (tool: string): (typeof TOOL_WORD)[ActivityTool] => TOOL_WORD[(tool in TOOL_WORD ? tool : 'read') as ActivityTool];

// The school-app modules an area is shown as: each has its 'module.<id>' word already.
export const AREA_IDS = [
  'setup', 'admissions', 'students', 'parents', 'staff', 'academics', 'attendance', 'timetable', 'proxy', 'homework', 'recovery',
  'exams', 'pulse', 'communication', 'ptm', 'events', 'complaints', 'fees', 'payroll', 'documents', 'compliance', 'reports',
  'early-warning', 'learning-genome', 'curriculum-gap', 'automation', 'career', 'twin', 'school-auditor', 'ai-tutors', 'raise-ticket',
] as const;
export type AreaId = (typeof AREA_IDS)[number];
