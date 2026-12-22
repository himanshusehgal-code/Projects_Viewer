import { spawnSync } from "node:child_process";

// Adds clearly labelled, fictional sample records to the existing remote D1 database.
// Safe to run repeatedly: stable IDs + INSERT OR IGNORE prevent duplicate demo rows.
// Usage: npm run seed:demo -- --remote

const remote = process.argv.includes("--remote");
const timestamp = new Date().toISOString();
const actor = "MIS";
const records = [
  ["demo-mis-report-001","mis","reports",{report_name:"DEMO - Monthly Sales Summary",period:"Dec 2026",owner:"Demo Finance Team",status:"Published",value:1250000,remarks:"Fictional sample record for product walkthrough."}],
  ["demo-mis-report-002","mis","reports",{report_name:"DEMO - Operations KPI Review",period:"Dec 2026",owner:"Demo Operations Team",status:"In Review",value:94.5,remarks:"Fictional sample record for product walkthrough."}],
  ["demo-task-001","tasks","tasks",{title:"DEMO - Review pending customer orders",assigned_to:"Aarav Sharma (Demo)",due_date:"2026-12-26",priority:"High",status:"In Progress",description:"Sample task showing assignment, due date, priority and status tracking."}],
  ["demo-task-002","tasks","tasks",{title:"DEMO - Prepare weekly MIS report",assigned_to:"Priya Verma (Demo)",due_date:"2026-12-28",priority:"Medium",status:"Open",description:"Fictional sample task. Safe to edit or delete."}],
  ["demo-task-003","tasks","tasks",{title:"DEMO - Verify warehouse stock",assigned_to:"Rohan Mehta (Demo)",due_date:"2026-12-24",priority:"Urgent",status:"Blocked",description:"Sample blocked task for workflow demonstration."}],
  ["demo-inventory-001","inventory","items",{sku:"DEMO-SKU-001",item_name:"Industrial Bearing 6205",category:"Spare Parts",quantity:48,reorder_level:20,unit:"Nos",location:"Demo Warehouse A"}],
  ["demo-inventory-002","inventory","items",{sku:"DEMO-SKU-002",item_name:"Hydraulic Hose 2m",category:"Hydraulics",quantity:8,reorder_level:15,unit:"Nos",location:"Demo Warehouse B"}],
  ["demo-inventory-003","inventory","items",{sku:"DEMO-SKU-003",item_name:"Safety Gloves",category:"Safety",quantity:120,reorder_level:30,unit:"Pairs",location:"Demo Store"}],
  ["demo-crm-lead-001","crm","leads",{company:"DEMO - Northstar Components",contact_name:"Karan Malhotra (Demo)",email:"karan@example.com",phone:"9000000001",source:"Website",stage:"Qualified",value:450000,next_follow_up:"2026-12-27"}],
  ["demo-crm-lead-002","crm","leads",{company:"DEMO - BluePeak Industries",contact_name:"Neha Kapoor (Demo)",email:"neha@example.com",phone:"9000000002",source:"Referral",stage:"Proposal",value:780000,next_follow_up:"2026-12-29"}],
  ["demo-hr-employee-001","hr","employees",{employee_code:"DEMO-EMP-001",name:"Aarav Sharma (Demo)",department:"Sales",email:"aarav@example.com",mobile:"9000000011",manager:"Demo Sales Manager",status:"Active"}],
  ["demo-hr-employee-002","hr","employees",{employee_code:"DEMO-EMP-002",name:"Priya Verma (Demo)",department:"Finance",email:"priya@example.com",mobile:"9000000012",manager:"Demo Finance Manager",status:"Active"}],
  ["demo-hr-leave-001","hr","leave_requests",{employee_code:"DEMO-EMP-002",employee_name:"Priya Verma (Demo)",leave_type:"Casual",from_date:"2026-12-29",to_date:"2026-12-30",days:2,status:"Pending",remarks:"Fictional sample leave request."}],
  ["demo-proc-request-001","procurement","purchase_requests",{request_no:"DEMO-PR-001",requested_by:"Rohan Mehta (Demo)",supplier:"Demo Industrial Supplies",item_description:"Hydraulic Hose 2m",quantity:25,estimated_cost:37500,required_by:"2027-01-05",status:"Pending Approval"}],
  ["demo-proc-request-002","procurement","purchase_requests",{request_no:"DEMO-PR-002",requested_by:"Aarav Sharma (Demo)",supplier:"Demo Safety Traders",item_description:"Safety Gloves",quantity:100,estimated_cost:12000,required_by:"2027-01-08",status:"Approved"}],
  ["demo-proc-supplier-001","procurement","suppliers",{supplier_code:"DEMO-SUP-001",supplier_name:"Demo Industrial Supplies",contact_person:"Vikram Singh (Demo)",email:"sales@example.com",phone:"9000000021",city:"Noida",status:"Active"}],
  ["demo-proc-supplier-002","procurement","suppliers",{supplier_code:"DEMO-SUP-002",supplier_name:"Demo Safety Traders",contact_person:"Meera Joshi (Demo)",email:"orders@example.com",phone:"9000000022",city:"Delhi",status:"Active"}]
];

const esc = (value) => String(value).replaceAll("'", "''");
const statements = records.map(([id, appId, entity, data]) => {
  const payload = esc(JSON.stringify(data));
  return `INSERT OR IGNORE INTO app_records
    (id, app_id, entity, data_json, created_by, updated_by, created_at, updated_at)
    SELECT '${esc(id)}', '${esc(appId)}', '${esc(entity)}', '${payload}', id, id, '${timestamp}', '${timestamp}'
    FROM users WHERE username = '${actor}' AND active = 1 LIMIT 1;`;
});
const sql = statements.join("\\n") +
  "\\nSELECT COUNT(*) AS demo_records_present FROM app_records WHERE id LIKE 'demo-%';";
const args = ["wrangler", "d1", "execute", "business-suite-db", remote ? "--remote" : "--local", "--command", sql, "--config", "api/wrangler.jsonc"];
const result = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.status !== 0) process.exit(result.status || 1);
console.log("\\nDemo data seed finished. Records are fictional, labelled DEMO, and safe to rerun.");
console.log("If the database has no active MIS user, seed MIS first and run this again.");
