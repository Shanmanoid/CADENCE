import type { Engineer } from "../types";

export const engineers: Engineer[] = [
  { id: "yunus-h",  name: "Yunus Huseynkhanov", initials: "YH", role: "em",     team: "platform", joinedAt: "2023-01-15T00:00:00.000Z" },
  { id: "maya-c",   name: "Maya Chen",          initials: "MC", role: "staff",  team: "platform", joinedAt: "2022-06-01T00:00:00.000Z" },
  { id: "lukas-w",  name: "Lukas Weber",        initials: "LW", role: "senior", team: "platform", joinedAt: "2023-04-20T00:00:00.000Z" },
  { id: "aisha-p",  name: "Aisha Patel",        initials: "AP", role: "senior", team: "platform", joinedAt: "2023-09-11T00:00:00.000Z" },
  { id: "marco-r",  name: "Marco Rossi",        initials: "MR", role: "mid",    team: "platform", joinedAt: "2024-03-04T00:00:00.000Z" },
  { id: "hana-k",   name: "Hana Kobayashi",     initials: "HK", role: "junior", team: "platform", joinedAt: "2025-08-01T00:00:00.000Z" },

  { id: "sofia-a",  name: "Sofia Alvarez",      initials: "SA", role: "staff",  team: "product",  joinedAt: "2022-10-10T00:00:00.000Z" },
  { id: "dmitri-v", name: "Dmitri Volkov",      initials: "DV", role: "senior", team: "product",  joinedAt: "2023-02-14T00:00:00.000Z" },
  { id: "priya-n",  name: "Priya Nair",         initials: "PN", role: "senior", team: "product",  joinedAt: "2023-07-22T00:00:00.000Z" },
  { id: "finn-o",   name: "Finn O'Brien",       initials: "FO", role: "mid",    team: "product",  joinedAt: "2024-01-09T00:00:00.000Z" },
  { id: "tomasz-k", name: "Tomasz Kowalski",    initials: "TK", role: "mid",    team: "product",  joinedAt: "2024-11-18T00:00:00.000Z" },
  { id: "lin-z",    name: "Lin Zhao",           initials: "LZ", role: "junior", team: "product",  joinedAt: "2025-09-15T00:00:00.000Z" },
];

export const engineersById: Record<string, Engineer> = Object.fromEntries(
  engineers.map((e) => [e.id, e]),
);
