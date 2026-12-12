import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CustomerRepository } from './customer.repository';
import { SHIPMENT_STATUSES } from '../common/constants';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface CreateShipmentBody {
  originBranchId?: number | string;
  receiverName?: string;
  receiverPhone?: string;
  receiverAddress?: string;
  receiverCity?: string;
  weightKg?: number | string;
}

@Injectable()
export class CustomerService {
  constructor(private readonly customerRepo: CustomerRepository) {}

  listBranches() {
    return this.customerRepo.findAllBranches();
  }

  async trackShipment(rawTrackingNo: string) {
    const trackingNo = rawTrackingNo?.trim().toUpperCase();
    if (!trackingNo) {
      throw new BadRequestException('Tracking number is required');
    }

    const header = await this.customerRepo.findTrackingHeader(trackingNo);
    if (!header) {
      throw new NotFoundException(`Shipment not found for tracking number: ${trackingNo}`);
    }

    const timeline = await this.customerRepo.findTrackingTimeline(trackingNo);

    return {
      ...header,
      timeline,
    };
  }

  async createShipment(userId: number, body: CreateShipmentBody) {
    const originBranchId = Number(body.originBranchId);
    const receiverName = body.receiverName?.trim();
    const receiverPhone = body.receiverPhone?.trim();
    const receiverAddress = body.receiverAddress?.trim();
    const receiverCity = body.receiverCity?.trim();
    const weightKg = Number(body.weightKg);

    if (
      !Number.isInteger(originBranchId) ||
      originBranchId <= 0 ||
      !receiverName ||
      !receiverPhone ||
      !receiverAddress ||
      !receiverCity ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0
    ) {
      throw new BadRequestException(
        'originBranchId, receiverName, receiverPhone, receiverAddress, receiverCity and a positive weightKg are required',
      );
    }

    if (!/^[0-9]{10,11}$/.test(receiverPhone)) {
      throw new BadRequestException(
        'receiverPhone must be 10 or 11 digits (e.g. 05321234567)',
      );
    }

    const customerId = await this.customerRepo.findCustomerIdByUserId(userId);
    if (!customerId) {
      throw new NotFoundException('Customer profile not found for this account');
    }

    const originBranch = await this.customerRepo.findBranchById(originBranchId);
    if (!originBranch) {
      throw new BadRequestException('Selected origin branch does not exist');
    }

    const destBranch = await this.customerRepo.findDestBranchByCity(receiverCity);
    if (!destBranch) {
      throw new BadRequestException(
        `No branch available in receiver city: ${receiverCity}`,
      );
    }

    const zone: 'LOCAL' | 'DOMESTIC' =
      originBranch.city.toLocaleLowerCase('tr-TR') ===
      destBranch.city.toLocaleLowerCase('tr-TR')
        ? 'LOCAL'
        : 'DOMESTIC';

    const tariff = await this.customerRepo.findTariffForWeight(zone, weightKg);
    if (!tariff) {
      throw new BadRequestException('Weight out of tariff range');
    }

    const deliveryDays = zone === 'LOCAL' ? 1 : 3;

    try {
      return await this.customerRepo.createShipmentWithInitialStatus({
        customerId,
        userId,
        originBranchId: originBranch.branchId,
        destBranchId: destBranch.branchId,
        receiverName,
        receiverPhone,
        receiverAddress,
        receiverCity: destBranch.city,
        weightKg,
        tariffId: tariff.tariffId,
        price: tariff.price,
        deliveryDays,
      });
    } catch (err: any) {
      if (err?.errorNum === 2290) {
        throw new BadRequestException('Invalid field format (check phone or weight)');
      }
      throw err;
    }
  }

  async listMyShipments(
    userId: number,
    query: { status?: string; from?: string; to?: string },
  ) {
    const status = query.status?.trim().toUpperCase() || null;
    const fromDate = query.from?.trim() || null;
    const toDate = query.to?.trim() || null;

    if (status && !(SHIPMENT_STATUSES as readonly string[]).includes(status)) {
      throw new BadRequestException(`Invalid status filter: ${status}`);
    }
    if (fromDate && !DATE_RE.test(fromDate)) {
      throw new BadRequestException('from must be in YYYY-MM-DD format');
    }
    if (toDate && !DATE_RE.test(toDate)) {
      throw new BadRequestException('to must be in YYYY-MM-DD format');
    }

    return this.customerRepo.findMyShipments({
      userId,
      status,
      fromDate,
      toDate,
    });
  }

  async cancelShipment(userId: number, rawShipmentId: string) {
    const shipmentId = Number(rawShipmentId);
    if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
      throw new BadRequestException('Invalid shipment ID');
    }

    const owned = await this.customerRepo.findOwnedShipmentStatus(shipmentId, userId);
    if (!owned) {
      throw new NotFoundException('Shipment not found');
    }

    if (owned.currentStatus !== 'CREATED') {
      throw new BadRequestException(
        `Only CREATED shipments can be cancelled (current status: ${owned.currentStatus})`,
      );
    }

    const deleted = await this.customerRepo.deleteCreatedShipment(
      shipmentId,
      owned.customerId,
    );
    if (deleted === 0) {
      throw new BadRequestException('Shipment could not be cancelled');
    }

    return { deleted: true, shipmentId };
  }
}
