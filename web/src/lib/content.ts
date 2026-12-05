/*
 * Static community content (team members) shown on the About page.
 * Responsibilities: hold plain data only. Does NOT fetch from a database or contain rendering logic.
 */
import type { TeamKey } from "./assets";

// Facts only from the community's own brief. No dates, winners or numbers were supplied, so none are shown.
// TODO(admin CMS): move to the LeadershipTeam / Achievements collections; `bio` is empty until the team supplies one.
export const TEAM: { key: TeamKey; name: string; role: string; bio?: string }[] = [
  { key: "aman-singh", name: "Aman Singh", role: "Founder" },
  { key: "siddhant-dubey", name: "Siddhant Dubey", role: "Founder" },
  { key: "aman-vishwakarma", name: "Aman Vishwakarma", role: "Co-founder" },
  { key: "abhishek-prajapati", name: "Abhishek Prajapati", role: "Co-founder" },
];

export const HISTORY = [
  { title: "Dev+ Code founded", year: "2022", text: "Started at Shri Ram Group of Institutions, Jabalpur." },
  { title: "BrahmaX Hackathon", text: "Collaborated in BrahmaX Hackathon organized by CodeCraX at Global Institute of Technology, Jabalpur." },
  { title: "Hack SRIT", text: "Participated in organizing and supporting Hack SRIT at Shri Ram Group of Institutions, Jabalpur." },
  { title: "AI Workshop", text: "AI-focused workshop hosted by Divysom Puhan." },
  { title: "100 Days Coding Challenge", text: "Conducted by Aman Singh and Abhishek Prajapati to encourage consistency in programming and practical learning." },
  { title: "Career Guidance Workshop", text: "Conducted by Aman Vishwakarma, helping students understand career opportunities and professional growth." },
];

export const TECH = [
  ["Artificial Intelligence", "Models, tools and real-world AI applications."],
  ["Generative AI", "Building with LLMs and generative models."],
  ["AI Agents", "Autonomous workflows that act on your behalf."],
  ["n8n Automation", "Connect apps and automate repetitive work."],
  ["Web Development", "Modern frontends, backends and APIs."],
  ["App Development", "Mobile apps from idea to store."],
  ["Python", "The language of data, scripts and AI."],
  ["Machine Learning", "From data to trained, useful models."],
  ["IoT", "Connected devices and sensors."],
  ["Robotics", "Hardware meets software."],
  ["DevOps", "Ship and run software reliably."],
  ["Cloud Computing", "Deploy and scale in the cloud."],
] as const;
