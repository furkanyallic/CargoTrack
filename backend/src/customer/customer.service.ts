import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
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

export interface UpdateProfileBody {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export interface ChangePasswordBody {
  currentPassword?: string;
  newPassword?: string;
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

  async getTariffQuote(query: {
    originBranchId?: string;
    receiverCity?: string;
    weightKg?: string;
  }) {
    const originBranchId = Number(query.originBranchId);
    const receiverCity = query.receiverCity?.trim();
    const weightKg = Number(query.weightKg);

    if (
      !Number.isInteger(originBranchId) ||
      originBranchId <= 0 ||
      !receiverCity ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0
    ) {
      throw new BadRequestException(
        'originBranchId, receiverCity and a positive weightKg are required',
      );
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
    const expectedDate = new Date();
    expectedDate.setDate(expectedDate.getDate() + deliveryDays);
    const expectedDelivery = expectedDate.toISOString().slice(0, 10);

    return {
      originBranchName: originBranch.branchName,
      originCity: originBranch.city,
      destBranchName: destBranch.branchName,
      destCity: destBranch.city,
      zone,
      weightKg,
      price: tariff.price,
      deliveryDays,
      expectedDelivery,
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

  async getMyShipmentDetail(userId: number, rawShipmentId: string) {
    const shipmentId = Number(rawShipmentId);
    if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
      throw new BadRequestException('Invalid shipment ID');
    }

    const detail = await this.customerRepo.findOwnedShipmentDetail(shipmentId, userId);
    if (!detail) {
      throw new NotFoundException('Shipment not found');
    }

    const timeline = await this.customerRepo.findTrackingTimeline(detail.trackingNo);
    return {
      ...detail,
      timeline,
    };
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

  async getProfile(userId: number) {
    const profile = await this.customerRepo.findProfileByUserId(userId);
    if (!profile) {
      throw new NotFoundException('Customer profile not found');
    }
    return profile;
  }

  async updateProfile(userId: number, body: UpdateProfileBody) {
    const fullName = body.fullName?.trim();
    const phone = body.phone?.trim();
    const address = body.address?.trim();
    const city = body.city?.trim();

    if (!fullName || !phone || !address || !city) {
      throw new BadRequestException('fullName, phone, address and city are required');
    }

    if (!/^[0-9]{10,11}$/.test(phone)) {
      throw new BadRequestException('Phone must be 10 or 11 digits (e.g. 05321234567)');
    }

    try {
      const updated = await this.customerRepo.updateProfileByUserId({
        userId,
        fullName,
        phone,
        address,
        city,
      });

      if (updated === 0) {
        throw new NotFoundException('Customer profile not found');
      }

      return this.customerRepo.findProfileByUserId(userId);
    } catch (err: any) {
      if (err?.errorNum === 2290) {
        throw new BadRequestException('Invalid phone format (must be 10-11 digits)');
      }
      throw err;
    }
  }

  async changePassword(userId: number, body: ChangePasswordBody) {
    const currentPassword = body.currentPassword;
    const newPassword = body.newPassword;

    if (!currentPassword || !newPassword) {
      throw new BadRequestException('currentPassword and newPassword are required');
    }

    if (newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters');
    }

    if (newPassword === currentPassword) {
      throw new BadRequestException('New password must be different from current password');
    }

    const storedHash = await this.customerRepo.findPasswordHashByUserId(userId);
    if (!storedHash) {
      throw new NotFoundException('User account not found');
    }

    const matches = await bcrypt.compare(currentPassword, storedHash);
    if (!matches) {
      throw new BadRequestException('Current password is incorrect');
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await this.customerRepo.updatePasswordHashByUserId(userId, newHash);

    return { updated: true };
  }
}
