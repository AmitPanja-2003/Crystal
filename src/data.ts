export type Employee = {
  id: string;
  name: string;
  title: string;
  initials: string;
  color: string;
};

export const manager = {
  id: "manager-01",
  name: "Alex Morgan",
  email: "manager@crystal.test",
  password: "crystal2026",
};

export const employees: Employee[] = [
  { id: "emp-001", name: "Maya Chen", title: "Operations Lead", initials: "MC", color: "lilac" },
  { id: "emp-002", name: "Noah Williams", title: "Product Designer", initials: "NW", color: "peach" },
  { id: "emp-003", name: "Priya Sharma", title: "People Partner", initials: "PS", color: "mint" },
  { id: "emp-004", name: "Ethan Brooks", title: "Software Engineer", initials: "EB", color: "blue" },
  { id: "emp-005", name: "Isabella Rossi", title: "Customer Success", initials: "IR", color: "rose" },
  { id: "emp-006", name: "Lucas Martin", title: "Finance Analyst", initials: "LM", color: "yellow" },
  { id: "emp-007", name: "Amara Okafor", title: "Marketing Manager", initials: "AO", color: "peach" },
  { id: "emp-008", name: "Oliver Kim", title: "Data Analyst", initials: "OK", color: "lilac" },
  { id: "emp-009", name: "Sofia Garcia", title: "Account Executive", initials: "SG", color: "mint" },
  { id: "emp-010", name: "Arjun Patel", title: "Supply Planner", initials: "AP", color: "blue" },
  { id: "emp-011", name: "Grace Thompson", title: "UX Researcher", initials: "GT", color: "rose" },
  { id: "emp-012", name: "Leo Fischer", title: "Quality Specialist", initials: "LF", color: "yellow" },
  { id: "emp-013", name: "Zara Ahmed", title: "Communications Lead", initials: "ZA", color: "lilac" },
  { id: "emp-014", name: "Henry Davis", title: "Business Analyst", initials: "HD", color: "peach" },
  { id: "emp-015", name: "Mei Lin", title: "Product Manager", initials: "ML", color: "mint" },
  { id: "emp-016", name: "Daniel Costa", title: "IT Support", initials: "DC", color: "blue" },
  { id: "emp-017", name: "Ava Johnson", title: "Recruiter", initials: "AJ", color: "rose" },
  { id: "emp-018", name: "Rohan Mehta", title: "Logistics Coordinator", initials: "RM", color: "yellow" },
  { id: "emp-019", name: "Chloe Wilson", title: "Content Strategist", initials: "CW", color: "lilac" },
  { id: "emp-020", name: "Mateo Silva", title: "Operations Associate", initials: "MS", color: "peach" },
];

export const scoreCategories = [
  { key: "output_quality", label: "Output quality", hint: "Accuracy, craft & impact" },
  { key: "attendance", label: "Attendance", hint: "Reliability & consistency" },
  { key: "teamwork", label: "Teamwork", hint: "Collaboration & support" },
] as const;

export type ScoreKey = (typeof scoreCategories)[number]["key"];

export type Review = {
  id: string;
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  manager_name: string;
  created_at: string;
};

export type Scores = Record<ScoreKey, number>;

export const ratingLabel = (score: number) =>
  ["", "Needs focus", "Developing", "Solid", "Strong", "Exceptional"][score] ?? "Not rated";
