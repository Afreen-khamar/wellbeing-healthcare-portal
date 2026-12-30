import mongoose from 'mongoose';
import { HttpError } from '../middleware/errorHandler';
import { ClientModel } from '../models/Client.model';
import { EmployeeModel } from '../models/Employee.model';
import {
  StaffAssignmentModel,
  type IStaffAssignment,
} from '../models/StaffAssignment.model';
import { assertValidObjectId } from '../utils/objectId';

const EMPLOYEE_POPULATE_FIELDS =
  'employeeCode fullName phone role department status photoUrl';

export async function getClientAssignments(
  clientId: string,
  activeOnly = false,
): Promise<IStaffAssignment[]> {
  const clientObjectId = assertValidObjectId(clientId, 'client ID');
  const clientExists = await ClientModel.exists({ _id: clientObjectId });
  if (!clientExists) {
    throw new HttpError(404, 'Client not found.');
  }

  const filter: Record<string, unknown> = { clientId: clientObjectId };
  if (activeOnly) {
    filter.status = 'active';
  }

  return StaffAssignmentModel.find(filter)
    .populate('employeeId', EMPLOYEE_POPULATE_FIELDS)
    .populate('replacedByEmployeeId', EMPLOYEE_POPULATE_FIELDS)
    .sort({ createdAt: -1 })
    .exec();
}

export async function assignEmployeesToClient(
  clientId: string,
  input: { employeeIds: string[]; startDate: string; roleNote?: string },
): Promise<IStaffAssignment[]> {
  const clientObjectId = assertValidObjectId(clientId, 'client ID');
  const uniqueIds = Array.from(new Set(input.employeeIds));
  const empObjectIds = uniqueIds.map((eid) =>
    assertValidObjectId(eid, 'employee ID'),
  );

  const session = await mongoose.startSession();
  try {
    let createdRecords: IStaffAssignment[] = [];

    await session.withTransaction(async () => {
      const client = await ClientModel.findById(clientObjectId).session(session);
      if (!client) {
        throw new HttpError(404, 'Client not found.');
      }
      if (client.status !== 'active') {
        throw new HttpError(
          409,
          'Cannot assign staff to a completed client.',
        );
      }

      const employees = await EmployeeModel.find({
        _id: { $in: empObjectIds },
      }).session(session);

      if (employees.length !== empObjectIds.length) {
        throw new HttpError(404, 'One or more selected employees do not exist.');
      }

      const inactive = employees.find((e) => e.status !== 'active');
      if (inactive) {
        throw new HttpError(
          409,
          `Employee ${inactive.fullName} (${inactive.employeeCode}) is not active.`,
        );
      }

      const existingActive = await StaffAssignmentModel.findOne({
        clientId: clientObjectId,
        employeeId: { $in: empObjectIds },
        status: 'active',
      }).session(session);

      if (existingActive) {
        throw new HttpError(
          409,
          'One or more selected employees are already actively assigned to this client.',
        );
      }

      const docs = empObjectIds.map((employeeId) => ({
        clientId: clientObjectId,
        employeeId,
        roleNote: input.roleNote?.trim() || undefined,
        startDate: input.startDate,
        status: 'active' as const,
      }));

      createdRecords = await StaffAssignmentModel.insertMany(docs, { session });
    });

    return StaffAssignmentModel.find({
      _id: { $in: createdRecords.map((r) => r._id) },
    })
      .populate('employeeId', EMPLOYEE_POPULATE_FIELDS)
      .exec();
  } finally {
    await session.endSession();
  }
}

/**
 * Replaces an active staff assignment inside a MongoDB transaction.
 * Never overwrites or deletes the old assignment: marks it 'replaced'
 * with replacement metadata and creates a new 'active' assignment record.
 */
export async function replaceStaffAssignment(
  assignmentId: string,
  input: { replacementEmployeeId: string; replacedDate: string; reason?: string },
): Promise<{ previous: IStaffAssignment; replacement: IStaffAssignment }> {
  const assignmentObjectId = assertValidObjectId(assignmentId, 'assignment ID');
  const replacementEmpObjectId = assertValidObjectId(
    input.replacementEmployeeId,
    'replacement employee ID',
  );

  const session = await mongoose.startSession();
  try {
    let previousId: mongoose.Types.ObjectId | null = null;
    let replacementId: mongoose.Types.ObjectId | null = null;

    await session.withTransaction(async () => {
      const existing =
        await StaffAssignmentModel.findById(assignmentObjectId).session(session);
      if (!existing) {
        throw new HttpError(404, 'Assignment record not found.');
      }
      if (existing.status !== 'active') {
        throw new HttpError(
          409,
          'Only an active staff assignment can be replaced.',
        );
      }
      if (existing.employeeId.equals(replacementEmpObjectId)) {
        throw new HttpError(
          400,
          'Replacement employee must be different from the currently assigned employee.',
        );
      }

      const client = await ClientModel.findById(existing.clientId).session(
        session,
      );
      if (!client || client.status !== 'active') {
        throw new HttpError(
          409,
          'Cannot replace staff on a completed client.',
        );
      }

      const replacementEmp = await EmployeeModel.findById(
        replacementEmpObjectId,
      ).session(session);
      if (!replacementEmp) {
        throw new HttpError(404, 'Replacement employee not found.');
      }
      if (replacementEmp.status !== 'active') {
        throw new HttpError(
          409,
          `Replacement employee ${replacementEmp.fullName} is not active.`,
        );
      }

      const alreadyActive = await StaffAssignmentModel.findOne({
        clientId: existing.clientId,
        employeeId: replacementEmpObjectId,
        status: 'active',
      }).session(session);
      if (alreadyActive) {
        throw new HttpError(
          409,
          'Replacement employee is already actively assigned to this client.',
        );
      }

      existing.status = 'replaced';
      existing.endDate = input.replacedDate;
      existing.replacedByEmployeeId = replacementEmpObjectId;
      existing.replacedDate = input.replacedDate;
      existing.replacementReason = input.reason?.trim() || undefined;
      await existing.save({ session });

      const [newAssignment] = await StaffAssignmentModel.create(
        [
          {
            clientId: existing.clientId,
            employeeId: replacementEmpObjectId,
            roleNote: existing.roleNote,
            startDate: input.replacedDate,
            status: 'active',
          },
        ],
        { session },
      );

      previousId = existing._id as mongoose.Types.ObjectId;
      replacementId = newAssignment._id as mongoose.Types.ObjectId;
    });

    const [previous, replacement] = await Promise.all([
      StaffAssignmentModel.findById(previousId)
        .populate('employeeId', EMPLOYEE_POPULATE_FIELDS)
        .populate('replacedByEmployeeId', EMPLOYEE_POPULATE_FIELDS)
        .exec(),
      StaffAssignmentModel.findById(replacementId)
        .populate('employeeId', EMPLOYEE_POPULATE_FIELDS)
        .exec(),
    ]);

    if (!previous || !replacement) {
      throw new HttpError(500, 'Failed to load replacement records.');
    }

    return { previous, replacement };
  } finally {
    await session.endSession();
  }
}

/**
 * Removes an employee from active assignment without deleting the historical record.
 */
export async function removeStaffAssignment(
  assignmentId: string,
  input: { endDate: string; reason?: string },
): Promise<IStaffAssignment> {
  const assignmentObjectId = assertValidObjectId(assignmentId, 'assignment ID');
  const existing = await StaffAssignmentModel.findById(assignmentObjectId).exec();
  if (!existing) {
    throw new HttpError(404, 'Assignment record not found.');
  }
  if (existing.status !== 'active') {
    throw new HttpError(
      409,
      'Only an active staff assignment can be removed.',
    );
  }

  existing.status = 'removed';
  existing.endDate = input.endDate;
  existing.replacementReason = input.reason?.trim() || undefined;
  await existing.save();

  const populated = await StaffAssignmentModel.findById(existing._id)
    .populate('employeeId', EMPLOYEE_POPULATE_FIELDS)
    .exec();

  if (!populated) {
    throw new HttpError(500, 'Failed to load updated assignment.');
  }
  return populated;
}
