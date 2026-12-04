import profileData from "@content/profile.json";
import skillsData from "@content/skills.json";
import projectsData from "@content/projects.json";
import experienceData from "@content/experience.json";
import linksData from "@content/links.json";
import contactData from "@content/contact.json";

export interface Profile {
  displayName: string;
  fullName: string;
  tagline: string;
  bio: string;
  education: {
    institution: string;
    degree: string;
    field: string;
    status: string;
  };
}

export interface SkillGroup {
  name: string;
  skills: string[];
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  stack: string[];
  role: string;
  links: { repo: string; demo: string };
  screenshots: string[];
}

export interface ExperienceEntry {
  type: string;
  title: string;
  description: string;
  period: string;
}

export function useContent() {
  return {
    profile: profileData as Profile,
    skills: (skillsData as { groups: SkillGroup[] }).groups,
    projects: (projectsData as { projects: Project[] }).projects,
    experience: (experienceData as { entries: ExperienceEntry[] }).entries,
    links: linksData as { github: string; linkedin: string; other: string[] },
    contact: contactData as { email: string },
  };
}
