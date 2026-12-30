import { HttpError } from '../middleware/errorHandler';
import { AdvanceModel } from '../models/Advance.model';
import { AttendanceModel } from '../models/Attendance.model';
import {
  EmployeeModel,
  type EmployeeStatus,
  type IEmployee,
} from '../models/Employee.model';
import { PayrollModel } from '../models/Payroll.model';
import { SalaryPaymentModel } from '../models/SalaryPayment.model';
import { StaffAssignmentModel } from '../models/StaffAssignment.model';
import { generateSequentialCode } from '../utils/counter';
import { assertValidObjectId } from '../utils/objectId';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface ListEmployeesParams {
  search?: string;
  status?: 'all' | EmployeeStatus;
}

export async function listEmployees(
  params: ListEmployeesParams,
): Promise<IEmployee[]> {
  const filter: Record<string, unknown> = {};

  if (params.status && params.status !== 'all') {
    filter.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [
      { fullName: regex },
      { employeeCode: regex },
      { phone: regex },
      { role: regex },
    ];
  }

  return EmployeeModel.find(filter).sort({ createdAt: -1 }).exec();
}

export async function getEmployeeById(id: string): Promise<IEmployee> {
  const objectId = assertValidObjectId(id, 'employee ID');
  const employee = await EmployeeModel.findById(objectId).exec();
  if (!employee) {
    throw new HttpError(404, 'Employee not found.');
  }
  return employee;
}

export async function createEmployee(
  input: Record<string, unknown>,
): Promise<IEmployee> {
  const employeeCode = await generateSequentialCode('employee');
  const created = await EmployeeModel.create({
    ...input,
    employeeCode,
  });
  return created;
}

export async function updateEmployee(
  id: string,
  input: Record<string, unknown>,
): Promise<IEmployee> {
  const objectId = assertValidObjectId(id, 'employee ID');
  const updated = await EmployeeModel.findByIdAndUpdate(
    objectId,
    { $set: input },
    { new: true, runValidators: true },
  ).exec();

  if (!updated) {
    throw new HttpError(404, 'Employee not found.');
  }
  return updated;
}

export async function changeEmployeeStatus(
  id: string,
  status: EmployeeStatus,
): Promise<IEmployee> {
  const objectId = assertValidObjectId(id, 'employee ID');
  const updated = await EmployeeModel.findByIdAndUpdate(
    objectId,
    { $set: { status } },
    { new: true, runValidators: true },
  ).exec();

  if (!updated) {
    throw new HttpError(404, 'Employee not found.');
  }
  return updated;
}

/**
 * Deletes an employee ONLY if they have zero historical records
 * (assignments, attendance, advances, payroll, or salary payments).
 * Preserves historical records by blocking unsafe deletes.
 */
export async function deleteEmployeeSafely(id: string): Promise<void> {
  const objectId = assertValidObjectId(id, 'employee ID');
  const employee = await EmployeeModel.findById(objectId).exec();
  if (!employee) {
    throw new HttpError(404, 'Employee not found.');
  }

  const [hasAssignment, hasAttendance, hasAdvance, hasPayroll, hasPayment] =
    await Promise.all([
      StaffAssignmentModel.exists({
        $or: [{ employeeId: objectId }, { replacedByEmployeeId: objectId }],
      }),
      AttendanceModel.exists({ employeeId: objectId }),
      AdvanceModel.exists({ employeeId: objectId }),
      PayrollModel.exists({ employeeId: objectId }),
      SalaryPaymentModel.exists({ employeeId: objectId }),
    ]);

  if (
    hasAssignment ||
    hasAttendance ||
    hasAdvance ||
    hasPayroll ||
    hasPayment
  ) {
    throw new HttpError(
      409,
      'Cannot delete employee with existing assignment, attendance, advance, or payroll history. Change status to inactive or left instead.',
    );
  }

  await EmployeeModel.deleteOne({ _id: objectId }).exec();
}
