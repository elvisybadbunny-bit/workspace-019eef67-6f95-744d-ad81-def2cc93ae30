import { db } from "@/lib/db";
import { withTenant } from "@/lib/core/tenant-context";
import { isRole, type Role } from "@/lib/core/roles";
import { generateNeyoLoginId } from "@/lib/services/identity.service";
import { normalizeKePhone } from "@/lib/validations/auth";
import type { SessionUser } from "@/lib/core/session";

export class StaffImportError extends Error {
  constructor(public code: "DUPLICATE" | "INVALID", message: string) {
    super(message);
    this.name = "StaffImportError";
  }
}

export interface StaffImportRow {
  fullName: string;
  role: string;
  phone?: string;
  email?: string;
  tscNumber?: string;
  nationalId?: string;
}

export interface StaffImportResult {
  totalRows: number;
  created: number;
  skipped: number;
  errors: { row: number; name: string; message: string }[];
}

function duplicatePreflight(rows: StaffImportRow[]) {
  const errors: { row: number; name: string; message: string }[] = [];
  const seen = new Map<string, number>();
  function check(rowNo: number, name: string, label: string, value?: string | null) {
    const v = (value || "").trim().toLowerCase();
    if (!v) return;
    const key = `${label}:${v}`;
    const first = seen.get(key);
    if (first) errors.push({ row: rowNo, name, message: `Duplicate ${label} in this file (already used on row ${first}).` });
    else seen.set(key, rowNo);
  }
  rows.forEach((r, i) => {
    const rowNo = i + 1;
    const name = r.fullName?.trim() || `Row ${rowNo}`;
    check(rowNo, name, "email", r.email);
    check(rowNo, name, "phone", r.phone ? normalizeKePhone(r.phone) ?? r.phone : null);
    check(rowNo, name, "TSC number", r.tscNumber);
    check(rowNo, name, "National ID", r.nationalId);
  });
  return errors;
}

/**
 * B.9/H.3/I.93 Staff Bulk Import Service.
 * Denies duplicate imports up-front across email, phone, TSC and National ID.
 */
export async function importStaffBatch(
  user: SessionUser,
  rows: StaffImportRow[]
): Promise<StaffImportResult> {
  return withTenant(user.tenantId, async () => {
    const fileDupes = duplicatePreflight(rows);
    if (fileDupes.length) {
      throw new StaffImportError("DUPLICATE", `Import denied: ${fileDupes[0].message}`);
    }

    const normalized = rows.map((r, i) => ({
      row: i + 1,
      fullName: r.fullName?.trim() || "",
      role: r.role?.toUpperCase().trim().replace(/\s+/g, "_") || "",
      phone: r.phone ? normalizeKePhone(r.phone) : null,
      rawPhone: r.phone,
      email: r.email?.trim().toLowerCase() || null,
      tscNumber: r.tscNumber?.trim() || null,
      nationalId: r.nationalId?.trim() || null,
    }));

    for (const r of normalized) {
      if (!r.fullName) throw new StaffImportError("INVALID", `Row ${r.row}: Full name is required.`);
      if (!isRole(r.role)) throw new StaffImportError("INVALID", `Row ${r.row}: Invalid role "${rows[r.row - 1].role}".`);
      if (r.rawPhone && !r.phone) throw new StaffImportError("INVALID", `Row ${r.row}: Invalid Kenyan phone number.`);
    }

    const emails = normalized.map((r) => r.email).filter(Boolean) as string[];
    const phones = normalized.map((r) => r.phone).filter(Boolean) as string[];
    const tscs = normalized.map((r) => r.tscNumber).filter(Boolean) as string[];
    const ids = normalized.map((r) => r.nationalId).filter(Boolean) as string[];

    const existingUsers = await db.user.findMany({
      where: { tenantId: user.tenantId, OR: [
        ...(emails.length ? [{ email: { in: emails } }] : []),
        ...(phones.length ? [{ phone: { in: phones } }] : []),
      ] },
      select: { email: true, phone: true, fullName: true },
    });
    const existingProfiles = await db.staffProfile.findMany({
      where: { tenantId: user.tenantId, OR: [
        ...(tscs.length ? [{ tscNumber: { in: tscs } }] : []),
        ...(ids.length ? [{ nationalId: { in: ids } }] : []),
      ] },
      select: { tscNumber: true, nationalId: true },
    });

    for (const r of normalized) {
      if (r.email && existingUsers.some((u) => u.email === r.email)) throw new StaffImportError("DUPLICATE", `Import denied: email "${r.email}" already exists.`);
      if (r.phone && existingUsers.some((u) => u.phone === r.phone)) throw new StaffImportError("DUPLICATE", `Import denied: phone "${r.phone}" already exists.`);
      if (r.tscNumber && existingProfiles.some((p) => p.tscNumber === r.tscNumber)) throw new StaffImportError("DUPLICATE", `Import denied: TSC number "${r.tscNumber}" already exists.`);
      if (r.nationalId && existingProfiles.some((p) => p.nationalId === r.nationalId)) throw new StaffImportError("DUPLICATE", `Import denied: National ID "${r.nationalId}" already exists.`);
    }

    const result: StaffImportResult = { totalRows: rows.length, created: 0, skipped: 0, errors: [] };

    for (const r of normalized) {
      const loginId = await generateNeyoLoginId();
      const staffUser = await db.user.create({
        data: {
          tenantId: user.tenantId,
          neyoLoginId: loginId,
          fullName: r.fullName,
          phone: r.phone,
          email: r.email,
          role: r.role as Role,
          isActive: true,
        },
      });
      await db.staffProfile.create({
        data: {
          tenantId: user.tenantId,
          userId: staffUser.id,
          tscNumber: r.tscNumber,
          nationalId: r.nationalId,
        },
      });
      result.created++;
    }

    await db.auditLog.create({
      data: {
        tenantId: user.tenantId,
        actorId: user.id,
        actorName: user.fullName,
        action: "hr.staff_bulk_imported",
        entityType: "user",
        entityId: user.id,
        metadata: JSON.stringify({ created: result.created, skipped: result.skipped }),
      },
    });

    return result;
  });
}
