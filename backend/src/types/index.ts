export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'SC' | 'VIEWER';
}

export interface Client {
  id: string;
  name: string;
  ndisNumber?: string;
  dob?: string;
  planGoals?: string;
  userId: string;
}

export interface Session {
  id: string;
  clientId: string;
  date: string;
  duration: number;
  description?: string;
  title?: string;
  summary?: string;
  goalsIdentified?: string;
  actionsIdentified?: string;
  dapText?: string;
  narrative?: string;
  imported?: boolean;
  bulkImported?: boolean;
  repeats?: Repeat[];
}

export interface Repeat {
  text: string;
  previousDate: string;
}

export interface Profile {
  id: string;
  clientId: string;
  budget: BudgetItem[];
  tasks: Task[];
  documents: Document[];
}

export interface BudgetItem {
  id?: string;
  category: string;
  supportPurpose?: string;
  totalFunded: number;
  used: number;
  remaining: number;
  whatItCanBeUsedFor?: string;
  recommendedSupports?: string;
  sourceDocId?: string;
}

export interface Task {
  id?: string;
  task: string;
  priority: 'high' | 'medium' | 'low';
  source: string;
  reason?: string;
  status: 'pending' | 'done';
  addedDate?: string;
  sourceDocId?: string;
}

export interface Document {
  id?: string;
  name: string;
  type: string;
  date: string;
  summary?: string;
  keyInfo?: string[];
  budgetItems?: BudgetItem[];
  recommendedTasks?: Task[];
  fileUrl?: string;
}

export interface Alert {
  id: string;
  clientId: string;
  text: string;
  createdAt: string;
  dismissed: boolean;
}

// API Request/Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GenerateNoteRequest {
  clientId: string;
  date: string;
  duration: number;
  description: string;
}

export interface GenerateNoteResponse {
  goalsIdentified: string;
  actionsIdentified: string;
  title: string;
  summary: string;
  dap: {
    data: string;
    assessment: string;
    plan: string;
  };
  narrative: string;
}

export interface ProcessDocumentRequest {
  text: string;
  type: string;
  fileName?: string;
}

export interface BulkParseRequest {
  clientId: string;
  text: string;
}