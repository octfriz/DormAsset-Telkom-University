import type {
  Asset,
  HelpTicket,
  IncidentReport,
  Loan,
  QcInspection,
  Review,
  User,
} from "@prisma/client";
import type {
  AssetDTO,
  HelpTicketDTO,
  IncidentReportDTO,
  LoanDTO,
  UserSummary,
} from "@/types/dorm";
import { prisma, withPrismaRetry } from "./prisma";

export const ACTIVE_ASSET_LOAN_STATUSES = [
  "MENUNGGU_PERSETUJUAN",
  "MENUNGGU_DROP_SR",
  "LOLOS_QC_SIAP_DIAMBIL",
  "SEDANG_DIPINJAM",
  "MENUNGGU_QC_KEMBALI",
  "BERMASALAH",
] as const;

export const FLAT_LOAN_INCLUDE = {
  asset: {
    select: {
      id: true,
      name: true,
      category: true,
      riskTier: true,
      conditionInitial: true,
      defectNotes: true,
      maxDurationHours: true,
      photoUrl: true,
      status: true,
      dormBuilding: true,
    },
  },
  qcInspections: {
    orderBy: { inspectedAt: "asc" as const },
  },
  incidentReports: {
    orderBy: { createdAt: "desc" as const },
  },
  reviews: true,
};

type FlatLoanAsset = Pick<
  Asset,
  | "id"
  | "name"
  | "category"
  | "riskTier"
  | "conditionInitial"
  | "defectNotes"
  | "maxDurationHours"
  | "photoUrl"
  | "status"
  | "dormBuilding"
>;

export type FlatLoanRecord = Loan & {
  asset: FlatLoanAsset;
  qcInspections: QcInspection[];
  incidentReports: IncidentReport[];
  reviews: Review[];
};

export type FlatIncidentRecord = IncidentReport & {
  loan?: {
    id: string;
    status: string;
    tierPath: string;
    borrowerId: string;
    ownerId: string;
    asset: Pick<Asset, "id" | "name" | "category" | "photoUrl" | "status">;
  } | null;
};

function fallbackUser(userId: string): UserSummary {
  return {
    id: userId,
    nim: "-",
    fullName: "Pengguna Asrama",
    emailSso: "",
    role: "STUDENT",
    dormBuilding: "-",
    roomNumber: "-",
    whatsappNumber: "-",
    trustScore: 5.0,
    totalCompletedLoans: 0,
    isClearanceLocked: false,
  };
}

export async function fetchDemoUsers() {
  return withPrismaRetry(() =>
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    })
  );
}

export function serializeUser(u: User): UserSummary & { createdAt: string } {
  return {
    id: u.id,
    nim: u.nim,
    fullName: u.fullName,
    emailSso: u.emailSso,
    role: u.role,
    dormBuilding: u.dormBuilding,
    roomNumber: u.roomNumber,
    whatsappNumber: u.whatsappNumber,
    trustScore: u.trustScore,
    totalCompletedLoans: u.totalCompletedLoans,
    isClearanceLocked: u.isClearanceLocked,
    createdAt: u.createdAt.toISOString(),
  };
}

export function serializeAsset(
  asset: Asset,
  usersById: Map<string, User>,
  activeLoans?: Array<{
    id: string;
    status: string;
    borrowerId: string;
    dueTime: Date;
  }>
): AssetDTO {
  const owner = usersById.get(asset.ownerId) ?? fallbackUser(asset.ownerId);
  return {
    id: asset.id,
    ownerId: asset.ownerId,
    name: asset.name,
    category: asset.category,
    riskTier: asset.riskTier,
    conditionInitial: asset.conditionInitial,
    defectNotes: asset.defectNotes,
    maxDurationHours: asset.maxDurationHours,
    photoUrl: asset.photoUrl,
    status: asset.status,
    dormBuilding: asset.dormBuilding,
    createdAt: asset.createdAt.toISOString(),
    owner: {
      id: owner.id,
      nim: owner.nim,
      fullName: owner.fullName,
      dormBuilding: owner.dormBuilding,
      roomNumber: owner.roomNumber,
      whatsappNumber: owner.whatsappNumber,
      trustScore: owner.trustScore,
      totalCompletedLoans: owner.totalCompletedLoans,
      role: owner.role,
    },
    ...(activeLoans
      ? {
          loans: activeLoans.map((l) => ({
            id: l.id,
            status: l.status,
            borrowerId: l.borrowerId,
            dueTime: l.dueTime.toISOString(),
          })),
        }
      : {}),
  };
}

export function serializeLoan(
  loan: FlatLoanRecord,
  usersById: Map<string, User>
): LoanDTO {
  const borrower =
    usersById.get(loan.borrowerId) ?? fallbackUser(loan.borrowerId);
  const owner = usersById.get(loan.ownerId) ?? fallbackUser(loan.ownerId);

  return {
    id: loan.id,
    assetId: loan.assetId,
    borrowerId: loan.borrowerId,
    ownerId: loan.ownerId,
    tierPath: loan.tierPath,
    purpose: loan.purpose,
    startTime: loan.startTime.toISOString(),
    dueTime: loan.dueTime.toISOString(),
    returnedAt: loan.returnedAt ? loan.returnedAt.toISOString() : null,
    status: loan.status,
    handoverPhotoUrl: loan.handoverPhotoUrl,
    returnPhotoUrl: loan.returnPhotoUrl,
    createdAt: loan.createdAt.toISOString(),
    asset: loan.asset,
    borrower: {
      id: borrower.id,
      nim: borrower.nim,
      fullName: borrower.fullName,
      dormBuilding: borrower.dormBuilding,
      roomNumber: borrower.roomNumber,
      whatsappNumber: borrower.whatsappNumber,
      trustScore: borrower.trustScore,
      totalCompletedLoans: borrower.totalCompletedLoans,
      isClearanceLocked: borrower.isClearanceLocked,
    },
    owner: {
      id: owner.id,
      nim: owner.nim,
      fullName: owner.fullName,
      dormBuilding: owner.dormBuilding,
      roomNumber: owner.roomNumber,
      whatsappNumber: owner.whatsappNumber,
      trustScore: owner.trustScore,
      totalCompletedLoans: owner.totalCompletedLoans,
    },
    qcInspections: loan.qcInspections.map((qc) => {
      const inspector = usersById.get(qc.srInspectorId);
      return {
        id: qc.id,
        loanId: qc.loanId,
        srInspectorId: qc.srInspectorId,
        stage: qc.stage,
        checkPhysicalBody: qc.checkPhysicalBody,
        checkCablePower: qc.checkCablePower,
        checkCompleteness: qc.checkCompleteness,
        qcPhotoUrl: qc.qcPhotoUrl,
        result: qc.result,
        notes: qc.notes,
        inspectedAt: qc.inspectedAt.toISOString(),
        srInspector: inspector
          ? {
              id: inspector.id,
              fullName: inspector.fullName,
              nim: inspector.nim,
              roomNumber: inspector.roomNumber,
            }
          : undefined,
      };
    }),
    incidentReports: loan.incidentReports.map((inc) => ({
      id: inc.id,
      loanId: inc.loanId,
      reporterId: inc.reporterId,
      assignedSrId: inc.assignedSrId,
      issueType: inc.issueType,
      description: inc.description,
      evidencePhotoUrl: inc.evidencePhotoUrl,
      resolutionStatus: inc.resolutionStatus,
      createdAt: inc.createdAt.toISOString(),
    })),
    reviews: loan.reviews.map((rev) => ({
      id: rev.id,
      loanId: rev.loanId,
      reviewerId: rev.reviewerId,
      targetUserId: rev.targetUserId,
      rating: rev.rating,
      tags: rev.tags,
      comment: rev.comment,
      createdAt: rev.createdAt.toISOString(),
    })),
  };
}

export function serializeIncident(
  inc: FlatIncidentRecord,
  usersById: Map<string, User>
): IncidentReportDTO {
  const reporter = usersById.get(inc.reporterId);
  const assignedSr = inc.assignedSrId
    ? usersById.get(inc.assignedSrId)
    : undefined;
  const loanBorrower = inc.loan
    ? usersById.get(inc.loan.borrowerId) ?? fallbackUser(inc.loan.borrowerId)
    : undefined;
  const loanOwner = inc.loan
    ? usersById.get(inc.loan.ownerId) ?? fallbackUser(inc.loan.ownerId)
    : undefined;

  return {
    id: inc.id,
    loanId: inc.loanId,
    reporterId: inc.reporterId,
    assignedSrId: inc.assignedSrId,
    issueType: inc.issueType,
    description: inc.description,
    evidencePhotoUrl: inc.evidencePhotoUrl,
    resolutionStatus: inc.resolutionStatus,
    createdAt: inc.createdAt.toISOString(),
    reporter: reporter
      ? {
          id: reporter.id,
          nim: reporter.nim,
          fullName: reporter.fullName,
          dormBuilding: reporter.dormBuilding,
          roomNumber: reporter.roomNumber,
          whatsappNumber: reporter.whatsappNumber,
        }
      : undefined,
    assignedSr: assignedSr
      ? {
          id: assignedSr.id,
          nim: assignedSr.nim,
          fullName: assignedSr.fullName,
          dormBuilding: assignedSr.dormBuilding,
          roomNumber: assignedSr.roomNumber,
        }
      : null,
    loan:
      inc.loan && loanBorrower && loanOwner
        ? {
            id: inc.loan.id,
            status: inc.loan.status,
            tierPath: inc.loan.tierPath,
            asset: inc.loan.asset,
            borrower: {
              id: loanBorrower.id,
              nim: loanBorrower.nim,
              fullName: loanBorrower.fullName,
              dormBuilding: loanBorrower.dormBuilding,
              roomNumber: loanBorrower.roomNumber,
              whatsappNumber: loanBorrower.whatsappNumber,
              isClearanceLocked: loanBorrower.isClearanceLocked,
              trustScore: loanBorrower.trustScore,
            },
            owner: {
              id: loanOwner.id,
              nim: loanOwner.nim,
              fullName: loanOwner.fullName,
              dormBuilding: loanOwner.dormBuilding,
              roomNumber: loanOwner.roomNumber,
              whatsappNumber: loanOwner.whatsappNumber,
            },
          }
        : null,
  };
}

export function serializeHelpTicket(
  ticket: HelpTicket,
  usersById: Map<string, User>
): HelpTicketDTO {
  const reporter = usersById.get(ticket.reporterId);
  return {
    id: ticket.id,
    reporterId: ticket.reporterId,
    dormBuilding: ticket.dormBuilding,
    topic: ticket.topic,
    message: ticket.message,
    status: ticket.status,
    createdAt: ticket.createdAt.toISOString(),
    reporter: reporter
      ? {
          id: reporter.id,
          nim: reporter.nim,
          fullName: reporter.fullName,
          dormBuilding: reporter.dormBuilding,
          roomNumber: reporter.roomNumber,
        }
      : undefined,
  };
}
