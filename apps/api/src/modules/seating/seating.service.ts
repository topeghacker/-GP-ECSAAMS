import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditLogService, type AuditActor } from '../audit/audit-log.service';
import type { SeatingPlanDocument } from '../database/schemas/seating-plans.schema';
import { RoomsService } from '../rooms/rooms.service';
import type { GenerateSeatingDto } from './dto/generate-seating.dto';
import type { SeatingConstraintsDto } from './dto/seating-constraints.dto';
import { OrToolsClient } from './or-tools-client';
import { SeatingRepository } from './seating.repository';

interface LayoutNode {
  id: string;
  data: { seatNumber: string; row: string; col: number; status: 'active' | 'disabled' | 'reserved' };
}

@Injectable()
export class SeatingService {
  constructor(
    private readonly seatingRepository: SeatingRepository,
    private readonly orToolsClient: OrToolsClient,
    private readonly auditLogService: AuditLogService,
  ) {}

  async generateSeatingPlan(examinationId: string, options: GenerateSeatingDto = {}, actor?: AuditActor) {
    const examination = await this.seatingRepository.findExaminationById(examinationId);
    if (!examination) {
      throw new NotFoundException('Examination not found.');
    }

    const roomId = options.roomId ?? examination.rooms[0]?.roomId;
    if (!roomId) {
      throw new BadRequestException('Examination has no assigned room for seating generation.');
    }

    const [students, roomLayout] = await Promise.all([
      this.seatingRepository.findStudentsForExamination(examination),
      this.seatingRepository.findRoomLayout(roomId),
    ]);

    if (!roomLayout) {
      throw new NotFoundException('Room layout not found.');
    }

    const nodes = ((roomLayout.layoutData as { nodes?: LayoutNode[] }).nodes ?? []).filter(
      (node) => node.data.status === 'active',
    );
    if (students.length === 0) {
      throw new BadRequestException('No active students found for examination.');
    }
    if (nodes.length < students.length) {
      throw new BadRequestException('Room does not have enough active seats for all students.');
    }

    const constraints = {
      separateSection: options.constraints?.separateSection ?? true,
      separateSiblings: options.constraints?.separateSiblings ?? true,
      gradeMixing: options.constraints?.gradeMixing ?? true,
      minDistance: options.constraints?.minDistance ?? 2,
    };

    const optimizationResult = await this.orToolsClient.optimizeSeating({
      students: students.map((student) => ({
        id: student.studentId,
        examNumber: student.examNumber,
        grade: student.grade,
        section: student.section ?? 'UNASSIGNED',
        siblingIds: student.siblingIds ?? [],
      })),
      seats: nodes.map((seat) => ({
        id: seat.id,
        seatNumber: seat.data.seatNumber,
        row: RoomsService.rowLabelToIndex(seat.data.row),
        col: seat.data.col,
        status: seat.data.status,
      })),
      constraints,
    });

    if (!optimizationResult.feasible) {
      throw new BadRequestException('No feasible seating plan could be generated for the supplied constraints.');
    }

    const studentMap = new Map(students.map((student) => [student.studentId, student]));
    const seatMap = new Map(
      nodes.map((seat) => [seat.id, { seatNumber: seat.data.seatNumber, row: RoomsService.rowLabelToIndex(seat.data.row), col: seat.data.col }]),
    );

    const assignments = optimizationResult.assignments.map((assignment) => {
      const student = studentMap.get(assignment.studentId);
      const seat = seatMap.get(assignment.seatId);
      if (!student || !seat) {
        throw new BadRequestException('Optimization result references unknown student or seat.');
      }

      return {
        studentId: student.studentId,
        examNumber: student.examNumber,
        grade: student.grade,
        section: student.section ?? 'UNASSIGNED',
        seatId: assignment.seatId,
        seatNumber: seat.seatNumber,
        row: seat.row,
        column: seat.col,
      };
    });

    const savedPlan = await this.seatingRepository.upsertPlan(
      { examinationId, roomId },
      {
        examinationId,
        roomId,
        assignments,
        generatedAt: new Date(),
        algorithm: 'ortools-cp-sat',
        conflictReport: [],
        status: 'generated',
        constraintSnapshot: constraints,
        layoutSnapshot: roomLayout.layoutData,
        stats: optimizationResult.stats,
        feasible: optimizationResult.feasible,
        studentCount: students.length,
        seatCount: nodes.length,
      },
    );

    await this.auditLogService.emit(actor, {
      entity: 'seatingPlan',
      entityId: savedPlan.id,
      action: 'seating.generated',
      newValue: savedPlan as Record<string, unknown>,
      metadata: { examinationId, roomId, students: students.length },
    });

    return this.toResponse(savedPlan);
  }

  async getSeatingPlan(examinationId: string) {
    const plans = await this.seatingRepository.findPlansByExamination(examinationId);
    return {
      examinationId,
      plans: plans.map((plan) => this.toResponse(plan)),
    };
  }

  async regeneratePlan(examinationId: string, newConstraints: GenerateSeatingDto, actor?: AuditActor) {
    return this.generateSeatingPlan(examinationId, newConstraints, actor);
  }

  async validatePlan(planId: string) {
    const plan = await this.seatingRepository.findPlanById(planId);
    if (!plan) {
      throw new NotFoundException('Seating plan not found.');
    }

    const constraints = plan.constraintSnapshot ?? {
      separateSection: true,
      separateSiblings: true,
      gradeMixing: true,
      minDistance: 2,
    };
    const assignments = plan.assignments ?? [];
    const layoutNodes = ((plan.layoutSnapshot as { nodes?: LayoutNode[] } | undefined)?.nodes ?? []).filter(Boolean);
    const seatPositions = new Map(
      layoutNodes.map((node) => [
        node.id,
        { row: RoomsService.rowLabelToIndex(node.data.row), col: node.data.col, seatNumber: node.data.seatNumber },
      ]),
    );

    const violations: string[] = [];
    for (let index = 0; index < assignments.length; index += 1) {
      for (let nextIndex = index + 1; nextIndex < assignments.length; nextIndex += 1) {
        const left = assignments[index];
        const right = assignments[nextIndex];
        const leftSeat = seatPositions.get(left.seatId);
        const rightSeat = seatPositions.get(right.seatId);
        if (!leftSeat || !rightSeat) {
          continue;
        }
        const distance = Math.abs(leftSeat.row - rightSeat.row) + Math.abs(leftSeat.col - rightSeat.col);
        if (constraints.separateSection && left.section === right.section && distance === 1) {
          violations.push(`${left.examNumber} and ${right.examNumber} are adjacent within the same section.`);
        }
        if (constraints.separateSiblings && (left.siblingIds ?? []).includes(right.studentId) && distance < constraints.minDistance) {
          violations.push(`${left.examNumber} and ${right.examNumber} violate sibling spacing.`);
        }
      }
    }

    return {
      planId,
      valid: violations.length === 0,
      violations,
      checkedAt: new Date().toISOString(),
    };
  }

  async getOccupancyReport(examinationId: string) {
    const plans = await this.seatingRepository.findPlansByExamination(examinationId);
    const roomReports = plans.map((plan) => ({
      planId: plan.id,
      roomId: plan.roomId,
      assignedSeats: plan.assignments.length,
      totalSeats: plan.seatCount ?? plan.assignments.length,
      utilization: plan.seatCount ? Number((plan.assignments.length / plan.seatCount).toFixed(2)) : 1,
      stats: plan.stats,
    }));

    return {
      examinationId,
      totalPlans: plans.length,
      totalAssignedSeats: roomReports.reduce((sum, report) => sum + report.assignedSeats, 0),
      totalSeats: roomReports.reduce((sum, report) => sum + report.totalSeats, 0),
      rooms: roomReports,
    };
  }

  private toResponse(plan: SeatingPlanDocument & { id?: string }) {
    return {
      planId: plan.id,
      examinationId: plan.examinationId,
      roomId: plan.roomId,
      assignments: plan.assignments,
      stats: plan.stats,
      feasible: plan.feasible,
      generatedAt: plan.generatedAt,
      constraints: plan.constraintSnapshot,
      layoutSnapshot: plan.layoutSnapshot,
    };
  }
}
