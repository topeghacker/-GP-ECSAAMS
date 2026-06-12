import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RequirePermission } from '../security/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard';
import { PermissionsGuard } from '../security/guards/permissions.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomQueryDto } from './dto/room-query.dto';
import { SaveLayoutDto } from './dto/save-layout.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { RoomsService } from './rooms.service';

const auditActorFromRequest = (request: Request & { user?: { sub?: string; role?: string } }) => ({
  userId: request.user?.sub,
  userRole: request.user?.role,
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
});

class DuplicateLayoutDto {
  targetRoomId!: string;
}

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @RequirePermission('rooms', 'create')
  @ApiOperation({ summary: 'Create room' })
  createRoom(@Body() dto: CreateRoomDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.roomsService.createRoom(dto, auditActorFromRequest(request));
  }

  @Get()
  @RequirePermission('rooms', 'read')
  @ApiOperation({ summary: 'List rooms with capacity and utilization stats' })
  findAll(@Query() query: RoomQueryDto) {
    return this.roomsService.findAll(query);
  }

  @Get('capacity-report')
  @RequirePermission('rooms', 'read')
  getCapacityReport() {
    return this.roomsService.getRoomCapacityReport();
  }

  @Get('available')
  @RequirePermission('rooms', 'read')
  getAvailableRooms(
    @Query('date') date: string,
    @Query('timeSlot') timeSlot: string,
    @Query('capacity', new ParseIntPipe({ optional: true })) capacity?: number,
  ) {
    return this.roomsService.getAvailableRooms(date, timeSlot, capacity);
  }

  @Get(':id')
  @RequirePermission('rooms', 'read')
  findOne(@Param('id') id: string) {
    return this.roomsService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('rooms', 'update')
  updateRoom(
    @Param('id') id: string,
    @Body() dto: UpdateRoomDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
  ) {
    return this.roomsService.updateRoom(id, dto, auditActorFromRequest(request));
  }

  @Post(':id/layout')
  @RequirePermission('rooms', 'update')
  saveLayout(
    @Param('id') id: string,
    @Body() dto: SaveLayoutDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
  ) {
    return this.roomsService.saveLayout(id, dto, auditActorFromRequest(request));
  }

  @Get(':id/layout')
  @RequirePermission('rooms', 'read')
  getLayout(@Param('id') id: string) {
    return this.roomsService.getLayout(id);
  }

  @Post(':id/duplicate-layout')
  @RequirePermission('rooms', 'update')
  duplicateLayout(
    @Param('id') sourceRoomId: string,
    @Body() body: DuplicateLayoutDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
  ) {
    return this.roomsService.duplicateLayout(sourceRoomId, body.targetRoomId, auditActorFromRequest(request));
  }
}
