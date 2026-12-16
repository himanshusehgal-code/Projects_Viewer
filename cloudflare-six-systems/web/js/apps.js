export const APPS = [
  { id: "mis", name: "MIS Management", short: "MIS", icon: "▦", description: "Reports, management information and KPIs", route: "/mis" },
  { id: "tasks", name: "Task Delegation", short: "Tasks", icon: "✓", description: "Assignments, deadlines and execution", route: "/tasks" },
  { id: "inventory", name: "Inventory", short: "Stock", icon: "▤", description: "Items, quantities and reorder levels", route: "/inventory" },
  { id: "crm", name: "CRM & Leads", short: "CRM", icon: "◎", description: "Leads, contacts and pipeline", route: "/crm" },
  { id: "hr", name: "HR & Leave", short: "HR", icon: "♙", description: "Employees and leave approvals", route: "/hr" },
  { id: "procurement", name: "Procurement", short: "Purchase", icon: "⇄", description: "Purchase requests and suppliers", route: "/procurement" }
];

export function appForRoute(pathname) {
  const route = (pathname || "/mis").split("/").filter(Boolean)[0] || "mis";
  return APPS.find((app) => app.id === route) || APPS[0];
}
