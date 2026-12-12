import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ALLOWED_STATUS_TRANSITIONS,
  SHIPMENT_STATUSES,
  ShipmentStatus,
} from '../common/constants';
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

  async assignCourier(
    branchId: number | null,
    shipmentId: number,
    body: { courierId?: number },
  ) {
    if (!branchId) {
      throw new ForbiddenException('Staff account is not assigned to a branch');
    }

    if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
      throw new BadRequestException('Invalid shipment ID');
    }

    const courierId = Number(body?.courierId);
    if (!Number.isInteger(courierId) || courierId <= 0) {
      throw new BadRequestException('Valid courierId is required');
    }

    const shipment = await this.branchRepo.findBranchShipmentById(
      shipmentId,
      branchId,
    );
    if (!shipment) {
      throw new NotFoundException('Shipment not found in your branch');
    }

    if (
      shipment.currentStatus === 'DELIVERED' ||
      shipment.currentStatus === 'RETURNED'
    ) {
      throw new BadRequestException(
        'Cannot assign a courier to a delivered or returned shipment',
      );
    }

    const courier = await this.branchRepo.findActiveBranchCourier(
      courierId,
      branchId,
    );
    if (!courier) {
      throw new BadRequestException(
        'Selected courier must be an active courier of your branch',
      );
    }

    await this.branchRepo.assignCourierToShipment(
      shipmentId,
      branchId,
      courierId,
    );

    return {
      shipmentId: shipment.shipmentId,
      trackingNo: shipment.trackingNo,
      courierId: courier.courierId,
      courierName: courier.fullName,
    };
  }

  async updateStatus(
    userId: number,
    branchId: number | null,
    shipmentId: number,
    body: { status?: string; note?: string; receivedByName?: string },
  ) {
    if (!branchId) {
      throw new ForbiddenException('Staff account is not assigned to a branch');
    }

    if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
      throw new BadRequestException('Invalid shipment ID');
    }

    const rawStatus = body?.status?.trim().toUpperCase();
    if (!rawStatus || !SHIPMENT_STATUSES.includes(rawStatus as ShipmentStatus)) {
      throw new BadRequestException('Valid status is required');
    }
    const nextStatus = rawStatus as ShipmentStatus;

    const note = body?.note?.trim() || null;
    const receivedByName = body?.receivedByName?.trim() || null;

    const shipment = await this.branchRepo.findBranchShipmentById(
      shipmentId,
      branchId,
    );
    if (!shipment) {
      throw new NotFoundException('Shipment not found in your branch');
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[shipment.currentStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new BadRequestException(
        `Invalid status transition: ${shipment.currentStatus} -> ${nextStatus}`,
      );
    }

    if (nextStatus === 'DELIVERED') {
      if (!shipment.courierId) {
        throw new BadRequestException(
          'Assign a courier before marking a shipment as DELIVERED',
        );
      }
      if (!receivedByName) {
        throw new BadRequestException(
          'receivedByName is required when marking a shipment as DELIVERED',
        );
      }
    }

    if (nextStatus === 'RETURNED' && !note) {
      throw new BadRequestException(
        'note (return reason) is required when marking a shipment as RETURNED',
      );
    }

    try {
      await this.branchRepo.updateShipmentStatus({
        shipmentId,
        branchId,
        userId,
        nextStatus,
        note,
        courierId: shipment.courierId,
        receivedByName,
      });
    } catch (err: any) {
      if (err?.errorNum === 1) {
        // ORA-00001: unique constraint violated (e.g. already delivered or returned)
        throw new ConflictException(
          'Delivery or return record already exists for this shipment',
        );
      }
      throw err;
    }

    return {
      shipmentId: shipment.shipmentId,
      trackingNo: shipment.trackingNo,
      previousStatus: shipment.currentStatus,
      currentStatus: nextStatus,
    };
  }
}
