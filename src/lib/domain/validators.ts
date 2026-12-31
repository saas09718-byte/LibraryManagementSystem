import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(200),
});

export const categorySchema = z.object({
  categoryName: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name cannot exceed 100 characters"),
});

export const createBookSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    author: z.string().trim().min(1, "Author is required").max(150),
    isbn: z.string().trim().min(4, "ISBN must be at least 4 characters").max(20, "ISBN cannot exceed 20 characters"),
    categoryId: z.coerce.number().int().positive("Select a valid category"),
    totalCopies: z.coerce.number().int().min(1, "Total copies must be at least 1").max(10000),
    availableCopies: z.coerce.number().int().min(0, "Available copies cannot be negative").max(10000).optional(),
  })
  .refine((data) => data.availableCopies === undefined || data.availableCopies <= data.totalCopies, {
    message: "Available copies cannot exceed total copies",
    path: ["availableCopies"],
  });

export const updateBookSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  author: z.string().trim().min(1, "Author is required").max(150),
  isbn: z.string().trim().min(4, "ISBN must be at least 4 characters").max(20),
  categoryId: z.coerce.number().int().positive("Select a valid category"),
  totalCopies: z.coerce.number().int().min(1, "Total copies must be at least 1").max(10000),
});

export const memberSchema = z.object({
  memberName: z.string().trim().min(2, "Member name must be at least 2 characters").max(150),
  phone: z.string().trim().min(6, "Phone number is required").max(30),
  email: z.string().trim().email("Enter a valid email address").max(150),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const borrowSchema = z.object({
  memberId: z.coerce.number().int().positive("Select a member"),
  bookIds: z.array(z.coerce.number().int().positive()).min(1, "Select at least one book to borrow").max(20, "A single loan cannot exceed 20 books"),
  loanDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Loan date must be YYYY-MM-DD"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must be YYYY-MM-DD").optional(),
});

export const returnItemSchema = z.object({
  loanDetailId: z.coerce.number().int().positive("Loan item ID is required"),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Return date must be YYYY-MM-DD"),
});

export const createUserSchema = z.object({
  username: z.string().trim().min(3, "Username must be at least 3 characters").max(80).regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, dots, underscores, or hyphens"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  role: z.enum(["Admin", "Librarian"]),
});

export const updateUserSchema = z.object({
  role: z.enum(["Admin", "Librarian"]).optional(),
  password: z.string().min(6, "Password must be at least 6 characters").max(128).optional(),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join("; ");
}
