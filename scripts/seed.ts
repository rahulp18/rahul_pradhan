import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import { Pool } from "pg";
import { count } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../src/db/schema";
import type {
  NewAchievement,
  NewCertification,
  NewEducation,
  NewExperience,
  NewGuideScript,
  NewProject,
  NewSkill,
} from "../src/db/schema";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");

  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema, casing: "snake_case" });
  const t = schema;

  console.log("Clearing existing content...");
  await db.delete(t.guideScript);
  await db.delete(t.achievement);
  await db.delete(t.certification);
  await db.delete(t.skill);
  await db.delete(t.project);
  await db.delete(t.education);
  await db.delete(t.experience);
  await db.delete(t.profile);

  console.log("Seeding profile...");
  await db.insert(t.profile).values({
    id: 1,
    fullName: "Rahul Pradhan",
    headline: "Full-stack software engineer building fast, friendly web apps",
    bio: "Hi, I'm Rahul. I build web products end to end, from database design to polished interfaces. I enjoy TypeScript, clean architecture and playful 3D on the web. (placeholder, edit in admin)",
    location: "India",
    email: "hello@example.com",
    phone: null,
    socials: {
      github: "https://github.com/example",
      linkedin: "https://linkedin.com/in/example",
    },
    availableForWork: true,
  });

  console.log("Seeding experience...");
  const experiences: NewExperience[] = [
    {
      company: "Example Labs",
      role: "Senior Software Engineer",
      employmentType: "full_time",
      location: "Remote",
      isRemote: true,
      companyUrl: "https://example.com",
      startDate: "2023-01-01",
      endDate: null,
      description: "Lead engineer on the customer platform. (placeholder)",
      highlights: [
        "Cut page load time by 40%",
        "Mentored four junior engineers",
      ],
      techStack: ["TypeScript", "Next.js", "PostgreSQL"],
      sortOrder: 0,
    },
    {
      company: "Sample Systems",
      role: "Software Engineer",
      employmentType: "full_time",
      location: "Bengaluru",
      startDate: "2020-06-01",
      endDate: "2022-12-31",
      description: "Built internal tools and APIs. (placeholder)",
      highlights: ["Shipped a billing dashboard", "Introduced CI/CD pipelines"],
      techStack: ["React", "Node.js", "AWS"],
      sortOrder: 1,
    },
    {
      company: "Demo Startup",
      role: "Software Engineering Intern",
      employmentType: "internship",
      location: "Pune",
      startDate: "2019-06-01",
      endDate: "2019-12-31",
      description: "Worked on the web frontend. (placeholder)",
      highlights: ["Built a reusable component library"],
      techStack: ["JavaScript", "React"],
      sortOrder: 2,
    },
  ];
  await db.insert(t.experience).values(experiences);

  console.log("Seeding education...");
  const education: NewEducation[] = [
    {
      institution: "Example Institute of Technology",
      degree: "B.Tech",
      fieldOfStudy: "Computer Science",
      location: "India",
      startDate: "2016-08-01",
      endDate: "2020-05-31",
      grade: "8.5 CGPA",
      sortOrder: 0,
    },
    {
      institution: "Sample Senior Secondary School",
      degree: "Higher Secondary",
      fieldOfStudy: "Science",
      location: "India",
      startDate: "2014-04-01",
      endDate: "2016-03-31",
      grade: "90%",
      sortOrder: 1,
    },
  ];
  await db.insert(t.education).values(education);

  console.log("Seeding projects...");
  const projects: NewProject[] = [
    {
      title: "Portfolio Tour",
      slug: "portfolio-tour",
      summary: "A 3D portfolio guided by a friendly robot. (placeholder)",
      description: "Placeholder description.",
      techStack: ["Next.js", "Three.js", "Drizzle"],
      repoUrl: "https://github.com/example/portfolio",
      featured: true,
      startDate: "2026-01-01",
      sortOrder: 0,
    },
    {
      title: "TaskFlow",
      slug: "taskflow",
      summary: "A kanban-style task manager with realtime sync. (placeholder)",
      techStack: ["React", "Node.js", "WebSockets"],
      repoUrl: "https://github.com/example/taskflow",
      liveUrl: "https://example.com/taskflow",
      featured: true,
      startDate: "2024-03-01",
      endDate: "2024-09-01",
      sortOrder: 1,
    },
    {
      title: "CLI Notes",
      slug: "cli-notes",
      summary: "A tiny command-line notes app. (placeholder)",
      techStack: ["Go"],
      repoUrl: "https://github.com/example/cli-notes",
      featured: false,
      sortOrder: 2,
    },
    {
      title: "Weather Widget",
      slug: "weather-widget",
      summary: "An embeddable weather widget. (placeholder)",
      techStack: ["TypeScript", "Vite"],
      featured: false,
      sortOrder: 3,
    },
  ];
  await db.insert(t.project).values(projects);

  console.log("Seeding skills...");
  const s = (
    name: string,
    category: NewSkill["category"],
    level: number,
    sortOrder: number,
  ): NewSkill => ({ name, category, level, sortOrder });
  const skills: NewSkill[] = [
    s("TypeScript", "language", 5, 0),
    s("JavaScript", "language", 5, 1),
    s("Go", "language", 3, 2),
    s("React", "frontend", 5, 3),
    s("Next.js", "frontend", 5, 4),
    s("Tailwind CSS", "frontend", 4, 5),
    s("Node.js", "backend", 4, 6),
    s("tRPC", "backend", 3, 7),
    s("PostgreSQL", "database", 4, 8),
    s("Redis", "database", 3, 9),
    s("Docker", "devops", 4, 10),
    s("GitHub Actions", "devops", 4, 11),
    s("AWS", "cloud", 3, 12),
    s("Vercel", "cloud", 4, 13),
    s("Git", "tools", 5, 14),
  ];
  await db.insert(t.skill).values(skills);

  console.log("Seeding certifications...");
  const certifications: NewCertification[] = [
    {
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      issueDate: "2023-05-01",
      credentialId: "PLACEHOLDER-123",
      sortOrder: 0,
    },
    {
      name: "Professional Scrum Developer",
      issuer: "Scrum.org",
      issueDate: "2022-02-01",
      sortOrder: 1,
    },
  ];
  await db.insert(t.certification).values(certifications);

  console.log("Seeding achievements...");
  const achievements: NewAchievement[] = [
    {
      title: "Hackathon Winner",
      description: "First place at an example hackathon. (placeholder)",
      date: "2021-10-01",
      sortOrder: 0,
    },
    {
      title: "Open Source Contributor",
      description: "Merged pull requests into popular projects. (placeholder)",
      date: "2022-06-01",
      sortOrder: 1,
    },
  ];
  await db.insert(t.achievement).values(achievements);

  console.log("Seeding guide scripts...");
  const guideScripts: NewGuideScript[] = [
    {
      station: "about",
      title: "About Me",
      lines: [
        "Hi! I'm Rahul's guide. Let me show you around.",
        "First stop: a quick intro to who Rahul is.",
      ],
      sortOrder: 0,
    },
    {
      station: "experience",
      title: "My Experience",
      lines: [
        "Here's where Rahul has worked.",
        "He has shipped real products with real users.",
        "Take a look at the highlights!",
      ],
      sortOrder: 1,
    },
    {
      station: "education",
      title: "My Education",
      lines: [
        "This is where Rahul learned the fundamentals.",
        "Always learning, never done!",
      ],
      sortOrder: 2,
    },
    {
      station: "projects",
      title: "My Projects",
      lines: [
        "Now for the fun part: projects!",
        "Each one taught Rahul something new.",
        "Click any card to dive deeper.",
      ],
      sortOrder: 3,
    },
    {
      station: "skills",
      title: "My Skills",
      lines: [
        "These are the tools Rahul reaches for most.",
        "The fuller the bar, the more comfortable he is.",
      ],
      sortOrder: 4,
    },
    {
      station: "contact",
      title: "Get in Touch",
      lines: [
        "That's the tour! Want to work together?",
        "Say hello, Rahul would love to hear from you.",
      ],
      sortOrder: 5,
    },
  ];
  await db.insert(t.guideScript).values(guideScripts);

  const tables = {
    profile: t.profile,
    experience: t.experience,
    education: t.education,
    project: t.project,
    skill: t.skill,
    certification: t.certification,
    achievement: t.achievement,
    guide_script: t.guideScript,
  };
  console.log("\nRow counts:");
  for (const [name, table] of Object.entries(tables)) {
    const [row] = await db.select({ n: count() }).from(table);
    console.log(`  ${name}: ${row.n}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
