import { NotFoundException } from '@nestjs/common';
import { RoomsService } from '../rooms.service';

describe('RoomsService', () => {
  const repository = {
    createRoom: jest.fn(),
    findRoomById: jest.fn(),
    updateRoom: jest.fn(),
    upsertLayout: jest.fn(),
    findLayout: jest.fn(),
    findAllRooms: jest.fn(),
    findLayoutsByRoomIds: jest.fn(),
    findExaminationsByRoomIds: jest.fn(),
    findBookedRoomIds: jest.fn(),
    countRooms: jest.fn(),
    findRooms: jest.fn(),
  };
  const auditLogService = { emit: jest.fn() };

  let service: RoomsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RoomsService(repository as never, auditLogService as never);
  });

  it('creates rooms and emits an audit event', async () => {
    repository.createRoom.mockResolvedValue({ id: 'room-1', toObject: () => ({ name: 'Hall 1', code: 'H1', campusId: 'campus' }) });

    const room = await service.createRoom({ name: 'Hall 1', code: 'H1', capacity: 40, campusId: 'campus' });

    expect(room.id).toBe('room-1');
    expect(auditLogService.emit).toHaveBeenCalledWith(undefined, expect.objectContaining({ action: 'room.created' }));
  });

  it('saves layouts and recalculates capacity from active seats', async () => {
    repository.findRoomById.mockResolvedValue({ id: 'room-1', name: 'Hall', code: 'H1', capacity: 40, campusId: 'campus' });
    repository.upsertLayout.mockResolvedValue({ roomId: 'room-1', seatCount: 2 });
    repository.updateRoom.mockResolvedValue({ id: 'room-1', capacity: 2 });

    const result = await service.saveLayout('room-1', {
      nodes: [
        { id: 'seat-A-1', type: 'seat', position: { x: 0, y: 0 }, data: { seatNumber: 'A1', row: 'A', col: 1, status: 'active', label: 'A1' } },
        { id: 'seat-A-2', type: 'seat', position: { x: 80, y: 0 }, data: { seatNumber: 'A2', row: 'A', col: 2, status: 'disabled', label: 'A2' } },
        { id: 'seat-A-3', type: 'seat', position: { x: 160, y: 0 }, data: { seatNumber: 'A3', row: 'A', col: 3, status: 'active', label: 'A3' } },
      ],
      edges: [],
      metadata: { roomId: 'room-1', rows: 1, cols: 3, seatCount: 0 },
    });

    expect(result.seatCount).toBe(2);
    expect(repository.updateRoom).toHaveBeenCalledWith('room-1', expect.objectContaining({ capacity: 2 }));
  });

  it('throws when a room is missing', async () => {
    repository.findRoomById.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});
