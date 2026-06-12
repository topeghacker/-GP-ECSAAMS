import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { FilterQuery } from 'mongoose';
import { AuditLogService, type AuditActor } from '../audit/audit-log.service';
import type { RoomDocument } from '../database/schemas/rooms.schema';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomQueryDto } from './dto/room-query.dto';
import { SaveLayoutDto, type RoomLayoutNodeDto } from './dto/save-layout.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { RoomsRepository } from './rooms.repository';

const rowLabelToIndex = (row: string) => {
  const numeric = Number(row);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return numeric;
  }

  return row
    .toUpperCase()
    .split('')
    .reduce((sum, char) => sum * 26 + (char.charCodeAt(0) - 64), 0);
};

@Injectable()
export class RoomsService {
  constructor(
    private readonly roomsRepository: RoomsRepository,
    private readonly auditLogService: AuditLogService,
  ) {}

  async createRoom(dto: CreateRoomDto, actor?: AuditActor) {
    const room = await this.roomsRepository.createRoom({
      ...dto,
      status: dto.status ?? 'active',
    });

    const response = { ...room.toObject(), id: room.id };
    await this.auditLogService.emit(actor, {
      entity: 'room',
      entityId: room.id,
      action: 'room.created',
      newValue: response,
      metadata: { campusId: room.campusId },
    });

    return response;
  }

  async updateRoom(id: string, dto: UpdateRoomDto, actor?: AuditActor) {
    const existing = await this.roomsRepository.findRoomById(id);
    if (!existing) {
      throw new NotFoundException('Room not found.');
    }

    const layout = await this.roomsRepository.findLayout(id);
    const recalculatedCapacity = layout?.seatCount ?? existing.capacity;
    const nextCapacity = dto.capacity ?? recalculatedCapacity;

    const updated = await this.roomsRepository.updateRoom(id, {
      ...dto,
      capacity: nextCapacity,
    });

    if (!updated) {
      throw new NotFoundException('Room not found after update.');
    }

    await this.auditLogService.emit(actor, {
      entity: 'room',
      entityId: id,
      action: 'room.updated',
      previousValue: existing as Record<string, unknown>,
      newValue: updated as Record<string, unknown>,
    });

    return updated;
  }

  async saveLayout(roomId: string, layoutData: SaveLayoutDto, actor?: AuditActor) {
    const room = await this.roomsRepository.findRoomById(roomId);
    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    if (layoutData.metadata.roomId !== roomId) {
      throw new BadRequestException('Layout metadata roomId must match target room.');
    }

    const seatCount = this.countActiveSeats(layoutData.nodes);
    const normalizedLayout = {
      nodes: layoutData.nodes,
      edges: Array.isArray(layoutData.edges) ? layoutData.edges : [],
      metadata: {
        ...layoutData.metadata,
        seatCount,
      },
    };

    const savedLayout = await this.roomsRepository.upsertLayout(
      roomId,
      normalizedLayout,
      seatCount,
      layoutData.metadata.templateName ?? room.layoutTemplate ?? room.name,
    );
    const updatedRoom = await this.roomsRepository.updateRoom(roomId, {
      capacity: seatCount,
      layoutTemplate: layoutData.metadata.templateName ?? room.layoutTemplate ?? room.name,
    });

    await this.auditLogService.emit(actor, {
      entity: 'roomLayout',
      entityId: roomId,
      action: 'room.layout.saved',
      newValue: savedLayout as Record<string, unknown>,
      metadata: { seatCount, roomCode: room.code },
    });

    return {
      room: updatedRoom,
      layout: savedLayout,
      seatCount,
    };
  }

  async getLayout(roomId: string) {
    const layout = await this.roomsRepository.findLayout(roomId);
    if (!layout) {
      throw new NotFoundException('Room layout not found.');
    }

    return layout;
  }

  async getAvailableRooms(date: string, timeSlot: string, capacity = 1) {
    const booked = await this.roomsRepository.findBookedRoomIds(new Date(date), timeSlot);
    const bookedRoomIds = new Set(booked.flatMap((entry) => entry.rooms.map((room) => room.roomId)));
    const rooms = await this.roomsRepository.findAllRooms({ status: { $ne: 'inactive' }, capacity: { $gte: capacity } });

    return rooms.filter((room) => !bookedRoomIds.has(room.id));
  }

  async getRoomCapacityReport() {
    const rooms = await this.roomsRepository.findAllRooms({});
    const layouts = await this.roomsRepository.findLayoutsByRoomIds(rooms.map((room) => room.id));
    const examinations = await this.roomsRepository.findExaminationsByRoomIds(rooms.map((room) => room.id));
    const layoutMap = new Map(layouts.map((layout) => [layout.roomId, layout]));

    const roomsWithStats = rooms.map((room) => {
      const layout = layoutMap.get(room.id);
      const nodes = ((layout?.layoutData as { nodes?: RoomLayoutNodeDto[] } | undefined)?.nodes ?? []) as RoomLayoutNodeDto[];
      const scheduled = examinations.filter((exam) => exam.rooms.some((assignedRoom) => assignedRoom.roomId === room.id));
      const activeSeats = nodes.filter((node) => node.data.status === 'active').length;
      const reservedSeats = nodes.filter((node) => node.data.status === 'reserved').length;
      const disabledSeats = nodes.filter((node) => node.data.status === 'disabled').length;
      const bookedCapacity = scheduled.reduce((sum, exam) => {
        const match = exam.rooms.find((assignedRoom) => assignedRoom.roomId === room.id);
        return sum + (match?.capacity ?? 0);
      }, 0);

      return {
        roomId: room.id,
        roomName: room.name,
        roomCode: room.code,
        capacity: room.capacity,
        activeSeats,
        reservedSeats,
        disabledSeats,
        scheduledExaminations: scheduled.length,
        bookedCapacity,
        utilizationRate: room.capacity > 0 ? Number((bookedCapacity / room.capacity).toFixed(2)) : 0,
      };
    });

    const totals = roomsWithStats.reduce(
      (accumulator, item) => ({
        totalRooms: accumulator.totalRooms + 1,
        totalCapacity: accumulator.totalCapacity + item.capacity,
        activeSeats: accumulator.activeSeats + item.activeSeats,
        reservedSeats: accumulator.reservedSeats + item.reservedSeats,
        disabledSeats: accumulator.disabledSeats + item.disabledSeats,
      }),
      { totalRooms: 0, totalCapacity: 0, activeSeats: 0, reservedSeats: 0, disabledSeats: 0 },
    );

    return {
      ...totals,
      averageUtilization:
        roomsWithStats.length > 0
          ? Number(
              (roomsWithStats.reduce((sum, room) => sum + room.utilizationRate, 0) / roomsWithStats.length).toFixed(2),
            )
          : 0,
      rooms: roomsWithStats,
    };
  }

  async duplicateLayout(sourceRoomId: string, targetRoomId: string, actor?: AuditActor) {
    const [sourceLayout, targetRoom] = await Promise.all([
      this.roomsRepository.findLayout(sourceRoomId),
      this.roomsRepository.findRoomById(targetRoomId),
    ]);

    if (!sourceLayout) {
      throw new NotFoundException('Source layout not found.');
    }

    if (!targetRoom) {
      throw new NotFoundException('Target room not found.');
    }

    const templateName = sourceLayout.templateName || `${targetRoom.name} template`;
    const duplicatedLayout = {
      ...(sourceLayout.layoutData as SaveLayoutDto),
      metadata: {
        ...((sourceLayout.layoutData as SaveLayoutDto).metadata ?? {}),
        roomId: targetRoomId,
        seatCount: sourceLayout.seatCount,
        templateName,
      },
    };

    const saved = await this.roomsRepository.upsertLayout(targetRoomId, duplicatedLayout, sourceLayout.seatCount, templateName);
    await this.roomsRepository.updateRoom(targetRoomId, {
      capacity: sourceLayout.seatCount,
      layoutTemplate: templateName,
    });

    await this.auditLogService.emit(actor, {
      entity: 'roomLayout',
      entityId: targetRoomId,
      action: 'room.layout.duplicated',
      newValue: saved as Record<string, unknown>,
      metadata: { sourceRoomId, targetRoomId },
    });

    return saved;
  }

  async findAll(filters: RoomQueryDto) {
    const filter: FilterQuery<RoomDocument> = {};
    if (filters.search) {
      filter.$or = [
        { name: { $regex: filters.search, $options: 'i' } },
        { code: { $regex: filters.search, $options: 'i' } },
      ];
    }
    if (filters.campusId) {
      filter.campusId = filters.campusId;
    }
    if (filters.building) {
      filter.building = filters.building;
    }
    if (filters.status) {
      filter.status = filters.status;
    }
    if (filters.minCapacity) {
      filter.capacity = { $gte: filters.minCapacity };
    }

    const skip = (filters.page - 1) * filters.limit;
    const sort = { [filters.sortBy]: filters.sortDirection === 'asc' ? 1 : -1 };
    const [rooms, total, layouts, examinations, bookedRoomIds] = await Promise.all([
      this.roomsRepository.findRooms(filter, skip, filters.limit, sort),
      this.roomsRepository.countRooms(filter),
      this.roomsRepository.findLayoutsByRoomIds((await this.roomsRepository.findRooms(filter, skip, filters.limit, sort)).map((room) => room.id)),
      this.roomsRepository.findExaminationsByRoomIds((await this.roomsRepository.findRooms(filter, skip, filters.limit, sort)).map((room) => room.id)),
      filters.date && filters.timeSlot
        ? this.roomsRepository.findBookedRoomIds(new Date(filters.date), filters.timeSlot)
        : Promise.resolve([]),
    ]);

    const layoutMap = new Map(layouts.map((layout) => [layout.roomId, layout]));
    const bookedSet = new Set(bookedRoomIds.flatMap((entry) => entry.rooms.map((room) => room.roomId)));

    const items = rooms.map((room) => {
      const layout = layoutMap.get(room.id);
      const nodes = ((layout?.layoutData as { nodes?: RoomLayoutNodeDto[] } | undefined)?.nodes ?? []) as RoomLayoutNodeDto[];
      const examsForRoom = examinations.filter((exam) => exam.rooms.some((assignedRoom) => assignedRoom.roomId === room.id));
      const activeSeats = nodes.filter((node) => node.data.status === 'active').length;
      const utilization = room.capacity > 0 ? Number((activeSeats / room.capacity).toFixed(2)) : 0;

      return {
        ...room,
        layoutSeatCount: layout?.seatCount ?? 0,
        activeSeats,
        disabledSeats: nodes.filter((node) => node.data.status === 'disabled').length,
        reservedSeats: nodes.filter((node) => node.data.status === 'reserved').length,
        scheduledExaminations: examsForRoom.length,
        isAvailable: filters.date && filters.timeSlot ? !bookedSet.has(room.id) : undefined,
        utilization,
      };
    });

    return {
      items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }

  async findOne(roomId: string) {
    const room = await this.roomsRepository.findRoomById(roomId);
    if (!room) {
      throw new NotFoundException('Room not found.');
    }

    const layout = await this.roomsRepository.findLayout(roomId);
    return { ...room, layout };
  }

  private countActiveSeats(nodes: RoomLayoutNodeDto[]) {
    return nodes.filter((node) => node.data.status === 'active').length;
  }

  static rowLabelToIndex = rowLabelToIndex;
}
