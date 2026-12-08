export interface UserSummary {
  id: string;
  nim: string;
  fullName: string;
  emailSso: string;
  role: string;
  dormBuilding: string;
  roomNumber: string;
  whatsappNumber: string;
  trustScore: number;
  totalCompletedLoans: number;
  isClearanceLocked: boolean;
}

export interface AssetDTO {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  riskTier: "UMUM" | "ELEKTRONIK" | string;
  conditionInitial: string;
  defectNotes: string | null;
  maxDurationHours: number;
  photoUrl: string;
  status: string;
  dormBuilding: string;
  createdAt: string;
  owner: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
    whatsappNumber?: string;
    trustScore: number;
    totalCompletedLoans: number;
    role?: string;
  };
  loans?: Array<{
    id: string;
    status: string;
    borrowerId: string;
    dueTime: string;
  }>;
}

export interface QcInspectionDTO {
  id: string;
  loanId: string;
  srInspectorId: string;
  stage: "AWAL" | "AKHIR" | string;
  checkPhysicalBody: boolean;
  checkCablePower: boolean;
  checkCompleteness: boolean;
  qcPhotoUrl: string;
  result: "LOLOS" | "GAGAL" | string;
  notes: string | null;
  inspectedAt: string;
  srInspector?: {
    id: string;
    fullName: string;
    nim: string;
    roomNumber: string;
  };
}

export interface IncidentReportDTO {
  id: string;
  loanId: string | null;
  reporterId: string;
  assignedSrId: string | null;
  issueType: string;
  description: string;
  evidencePhotoUrl: string | null;
  resolutionStatus: string;
  createdAt: string;
  reporter?: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
    whatsappNumber?: string;
  };
  assignedSr?: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
  } | null;
  loan?: {
    id: string;
    status: string;
    tierPath: string;
    asset: {
      id: string;
      name: string;
      category: string;
      photoUrl: string;
      status: string;
    };
    borrower: {
      id: string;
      nim: string;
      fullName: string;
      dormBuilding: string;
      roomNumber: string;
      whatsappNumber: string;
      isClearanceLocked: boolean;
      trustScore: number;
    };
    owner: {
      id: string;
      nim: string;
      fullName: string;
      dormBuilding: string;
      roomNumber: string;
      whatsappNumber: string;
    };
  } | null;
}

export interface ReviewDTO {
  id: string;
  loanId: string;
  reviewerId: string;
  targetUserId: string;
  rating: number;
  tags: string | null;
  comment: string | null;
  createdAt: string;
}

export interface LoanDTO {
  id: string;
  assetId: string;
  borrowerId: string;
  ownerId: string;
  tierPath: "MANDIRI" | "MIDMAN_SR" | string;
  purpose: string;
  startTime: string;
  dueTime: string;
  returnedAt: string | null;
  status: string;
  handoverPhotoUrl: string | null;
  returnPhotoUrl: string | null;
  createdAt: string;
  asset: {
    id: string;
    name: string;
    category: string;
    riskTier: string;
    conditionInitial: string;
    defectNotes: string | null;
    maxDurationHours: number;
    photoUrl: string;
    status: string;
    dormBuilding: string;
  };
  borrower: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
    whatsappNumber: string;
    trustScore: number;
    totalCompletedLoans: number;
    isClearanceLocked: boolean;
  };
  owner: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
    whatsappNumber: string;
    trustScore: number;
    totalCompletedLoans: number;
  };
  qcInspections: QcInspectionDTO[];
  incidentReports: IncidentReportDTO[];
  reviews: ReviewDTO[];
}

export interface HelpTicketDTO {
  id: string;
  reporterId: string;
  dormBuilding: string;
  topic: string;
  message: string;
  status: string;
  createdAt: string;
  reporter?: {
    id: string;
    nim: string;
    fullName: string;
    dormBuilding: string;
    roomNumber: string;
  };
}
