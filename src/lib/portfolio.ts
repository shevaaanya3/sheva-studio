import "server-only";
import { cache } from "react";
import { z } from "zod";
import edition from "@/data/edition.json";
import {
  profileSchema,
  projectSchema,
  published,
  type Project,
  type Profile,
} from "./model";
import { backend } from "./config";
import { publicClient } from "./supabase";

interface PortfolioRepository {
  projects(): Promise<Project[]>;
  profile(): Promise<Profile>;
}
const mock: PortfolioRepository = {
  async projects() {
    return published(z.array(projectSchema).parse(edition.projects));
  },
  async profile() {
    return profileSchema.parse(edition.profile);
  },
};
const live: PortfolioRepository = {
  async projects() {
    const { data, error } = await publicClient()
      .from("projects")
      .select("*")
      .eq("state", "published");
    if (error) throw error;
    return published(z.array(projectSchema).parse(data));
  },
  async profile() {
    const { data, error } = await publicClient()
      .from("profile")
      .select("*")
      .eq("id", 1)
      .single();
    if (error) throw error;
    return profileSchema.parse(data);
  },
};
function repository() {
  return backend() ? live : mock;
}
export const getProjects = cache(() => repository().projects());
export const getProfile = cache(() => repository().profile());
