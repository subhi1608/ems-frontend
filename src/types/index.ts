export type EmploymentType = 'full_time' | 'part_time' | 'contractor';
export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'ADMIN';
export type LeaveType = 'CASUAL' | 'SICK' | 'EARNED';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  managerId?: string;
  must_change_password?: boolean;
}

export interface Employee {
  id: string; first_name: string; last_name: string; full_name: string;
  email: string; job_title: string; department_id: number; country: string;
  salary: number; employment_type: EmploymentType; hire_date: string;
  is_active: boolean; termination_date: string | null;
  created_at: string; updated_at: string;
}

export interface CreateEmployeeInput {
  first_name: string; last_name: string; email: string; job_title: string;
  department_id: number; country: string; salary: number;
  employment_type: EmploymentType; hire_date: string;
}

export type UpdateEmployeeInput = Partial<CreateEmployeeInput>;

export interface EmployeeFilters {
  country?: string; job_title?: string; is_active?: boolean;
  search?: string; page?: number; limit?: number;
}

export interface PaginatedEmployees {
  employees: Employee[]; total: number; page: number; limit: number; totalPages: number;
}

export interface SalaryByCountry {
  country: string; min_salary: number; max_salary: number;
  avg_salary: number; employee_count: number;
}

export interface SalaryByJobTitle { job_title: string; avg_salary: number; employee_count: number }

export interface InsightSummary {
  total_employees: number; active_employees: number; former_employees: number; avg_salary: number;
  headcount_by_country: Array<{ country: string; count: number }>;
  headcount_by_department: Array<{ department: string; count: number }>;
}

export interface ApiResponse<T> { data: T }

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  managerComment: string | null;
  attachmentUrl: string | null;
  createdAt: string;
}

export interface LeaveBalance {
  employeeId: string;
  year: number;
  casualTotal: number; casualUsed: number; casualRemaining: number;
  sickTotal: number;   sickUsed: number;   sickRemaining: number;
  earnedTotal: number; earnedUsed: number; earnedRemaining: number;
}

export interface LeaveUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  managerId: string | null;
}

export interface ApplyLeaveInput {
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentUrl?: string;
}
