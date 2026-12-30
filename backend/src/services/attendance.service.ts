import { HttpError } from '../middleware/errorHandler';
import {
  AttendanceModel,
  type AttendanceStatus,
  type IAttendance,
} from '../models/Attendance.model';
import { EmployeeModel } from '../models/Employee.model';
import { assertValidObjectId } from '../utils/objectId';

const EMPLOYEE_POPULATE = 'employeeCode fullName role department status photoUrl';

export interface AttendanceQuery {
  date?: string;
  month?: string;
  employeeId?: string;
  status?: AttendanceStatus;
}

export async function listAttendance(
  query: AttendanceQuery,
): Promise<IAttendance[]> {
  const filter: Record<string, unknown> = {};

  if (query.date) {
    filter.date = query.date;
  } else if (query.month) {
    filter.date = { $regex: `^${query.month}-` };
  }

  if (query.employeeId) {
    filter.employeeId = assertValidObjectId(query.employeeId, 'employee ID');
  }

  if (query.status) {
    filter.status = query.status;
  }

  return AttendanceModel.find(filter)
    .populate('employeeId', EMPLOYEE_POPULATE)
    .sort({ date: -1, createdAt: -1 })
    .exec();
}

export async function markSingleAttendance(input: {
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
}): Promise<IAttendance> {
  const empObjectId = assertValidObjectId(input.employeeId, 'employee ID');
  const employeeExists = await EmployeeModel.exists({ _id: empObjectId });
  if (!employeeExists) {
    throw new HttpError(404, 'Employee not found.');
  }

  const existing = await AttendanceModel.exists({
    employeeId: empObjectId,
    date: input.date,
  });
  if (existing) {
    throw new HttpError(
      409,
      'Attendance record already exists for this employee on the selected date.',
    );
  }

  const includeTimes =
    input.status === 'present' || input.status === 'half_day';

  const created = await AttendanceModel.create({
    employeeId: empObjectId,
    date: input.date,
    status: input.status,
    checkIn: includeTimes ? input.checkIn : undefined,
    checkOut: includeTimes ? input.checkOut : undefined,
    note: input.note,
  });

  return created.populate('employeeId', EMPLOYEE_POPULATE);
}

export async function upsertBatchAttendance(
  records: Array<{
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    note?: string;
  }>,
): Promise<IAttendance[]> {
  const ops = records.map((item) => {
    const empObjectId = assertValidObjectId(item.employeeId, 'employee ID');
    const includeTimes =
      item.status === 'present' || item.status === 'half_day';

    return {
      updateOne: {
        filter: { employeeId: empObjectId, date: item.date },
        update: {
          $set: {
            status: item.status,
            checkIn: includeTimes ? item.checkIn : undefined,
            checkOut: includeTimes ? item.checkOut : undefined,
            note: item.note,
          },
        },
        upsert: true,
      },
    };
  });

  await AttendanceModel.bulkWrite(ops, { ordered: false });

  const dates = Array.from(new Set(records.map((r) => r.date)));
  const empIds = Array.from(
    new Set(records.map((r) => assertValidObjectId(r.employeeId, 'employee ID'))),
  );

  return AttendanceModel.find({
    date: { $in: dates },
    employeeId: { $in: empIds },
  })
    .populate('employeeId', EMPLOYEE_POPULATE)
    .sort({ date: -1 })
    .exec();
}

export async function updateAttendance(
  id: string,
  input: {
    status?: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    note?: string;
  },
): Promise<IAttendance> {
  const objectId = assertValidObjectId(id, 'attendance ID');
  const existing = await AttendanceModel.findById(objectId).exec();
  if (!existing) {
    throw new HttpError(404, 'Attendance record not found.');
  }

  const nextStatus = input.status ?? existing.status;
  const includeTimes = nextStatus === 'present' || nextStatus === 'half_day';

  existing.status = nextStatus;
  existing.checkIn = includeTimes ? input.checkIn ?? existing.checkIn : undefined;
  existing.checkOut = includeTimes
    ? input.checkOut ?? existing.checkOut
    : undefined;
  if (input.note !== undefined) {
    existing.note = input.note;
  }

  await existing.save();
  return existing.populate('employeeId', EMPLOYEE_POPULATE);
}
