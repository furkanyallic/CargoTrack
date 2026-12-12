import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { SHIPMENT_STATUSES, ShipmentStatus } from '../common/constants';
import {
  BranchCourierItem,
  BranchRepository,
  BranchShipmentItem,
} from './branch.repository';

@Injectable()
export class BranchService {
  constructor(private readonly branchRepo: BranchRepository) {}

  async getShipments(
    branchId: number | null,
    q?: string,
    status?: string,
  ): Promise<BranchShipmentItem[]> {
    if (!branchId) {
      throw new ForbiddenException('Staff account is not assigned to a branch');
    }

    const trimmedQ = q?.trim();
    const searchPattern = trimmedQ ? `%${trimmedQ}%` : null;

    let validatedStatus: ShipmentStatus | null = null;
    if (status && status.trim() !== '') {
      const normalized = status.trim().toUpperCase();
      if (!SHIPMENT_STATUSES.includes(normalized as ShipmentStatus)) {
        throw new BadRequestException(`Invalid shipment status: ${status}`);
      }
      validatedStatus = normalized as ShipmentStatus;
    }

    return this.branchRepo.findBranchShipments({
      branchId,
      searchPattern,
      status: validatedStatus,
      limit: 50,
    });
  }

  async getCouriers(branchId: number | null): Promise<BranchCourierItem[]> {
    if (!branchId) {
      throw new ForbiddenException('Staff account is not assigned to a branch');
    }

    return this.branchRepo.findBranchCouriers(branchId);
  }
}
