import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SeatingConstraintConfig } from './constraint-config';

export interface OptimizationStudent {
  id: string;
  examNumber: string;
  grade: string;
  section: string;
  siblingIds: string[];
}

export interface OptimizationSeat {
  id: string;
  seatNumber: string;
  row: number;
  col: number;
  status: 'active' | 'disabled' | 'reserved';
}

export interface OptimizationResponse {
  assignments: Array<{ studentId: string; seatId: string }>;
  stats: { utilization: number; violations: number; score: number };
  feasible: boolean;
}

@Injectable()
export class OrToolsClient {
  constructor(private readonly configService: ConfigService) {}

  async optimizeSeating(payload: {
    students: OptimizationStudent[];
    seats: OptimizationSeat[];
    constraints: SeatingConstraintConfig;
  }): Promise<OptimizationResponse> {
    const baseUrl = this.configService.get<string>('OR_TOOLS_SERVICE_URL', 'http://localhost:8000');
    const response = await fetch(`${baseUrl}/optimize/seating`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new ServiceUnavailableException(`OR-Tools service failed with status ${response.status}.`);
    }

    return (await response.json()) as OptimizationResponse;
  }
}
