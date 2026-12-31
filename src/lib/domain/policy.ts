import fs from "fs/promises";
import path from "path";
import { z } from "zod";

export const libraryPolicySchema = z.object({
  libraryName: z.string().trim().min(2, "Library name must be at least 2 characters").max(120),
  loanPeriodDays: z.coerce.number().int().min(1, "Loan period must be at least 1 day").max(90, "Loan period cannot exceed 90 days"),
  fineRatePerDay: z.coerce.number().min(0, "Fine rate cannot be negative").max(100, "Fine rate cannot exceed $100/day"),
});

export type LibraryPolicy = z.infer<typeof libraryPolicySchema>;

export const DEFAULT_POLICY: LibraryPolicy = {
  libraryName: "SETEC Central Library",
  loanPeriodDays: 7,
  fineRatePerDay: 0.5,
};

function getPolicyPath(): string {
  return process.env.LIBRARY_POLICY_PATH
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.LIBRARY_POLICY_PATH)
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), "config", "library-policy.json");
}

export async function getLibraryPolicy(): Promise<LibraryPolicy> {
  try {
    const raw = await fs.readFile(getPolicyPath(), "utf8");
    const parsed = libraryPolicySchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
    return DEFAULT_POLICY;
  } catch {
    return DEFAULT_POLICY;
  }
}

export async function saveLibraryPolicy(input: LibraryPolicy): Promise<LibraryPolicy> {
  const validated = libraryPolicySchema.parse(input);
  const filePath = getPolicyPath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  return validated;
}
