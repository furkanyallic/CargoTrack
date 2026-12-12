import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AdminRepository,
  REPORT_VIEW_DEFINITIONS,
  RUNTIME_INDEX_DEFINITIONS,
} from './admin.repository';

const VALID_VEHICLE_TYPES = ['VAN', 'TRUCK', 'MOTORCYCLE'];
const VALID_TARIFF_ZONES = ['LOCAL', 'DOMESTIC'];

@Injectable()
export class AdminService {
  constructor(private readonly repo: AdminRepository) {}

  private handleOracleError(err: any): never {
    const code = err?.errorNum;
    if (code === 1) {
      throw new ConflictException(
        'A record with this unique value already exists (ORA-00001).',
      );
    }
    if (code === 2292) {
      throw new ConflictException(
        'This record is in use and cannot be deleted (ORA-02292).',
      );
    }
    if (code === 2291) {
      throw new BadRequestException(
        'Referenced branch or vehicle does not exist (ORA-02291).',
      );
    }
    if (code === 2290) {
      throw new BadRequestException(
        'Value violates a database CHECK constraint (ORA-02290).',
      );
    }
    if (code === 955) {
      throw new ConflictException('Database object already exists (ORA-00955).');
    }
    throw err;
  }

  // ---------------- BRANCHES ----------------

  listBranches() {
    return this.repo.findAllBranches();
  }

  async createBranch(body: any) {
    const branchName = String(body?.branchName ?? '').trim();
    const city = String(body?.city ?? '').trim();
    const address = String(body?.address ?? '').trim();
    const phone = body?.phone ? String(body.phone).trim() : null;

    if (!branchName || !city || !address) {
      throw new BadRequestException('branchName, city and address are required.');
    }
    try {
      return await this.repo.createBranch({ branchName, city, address, phone });
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async updateBranch(branchId: number, body: any) {
    const branchName = String(body?.branchName ?? '').trim();
    const city = String(body?.city ?? '').trim();
    const address = String(body?.address ?? '').trim();
    const phone = body?.phone ? String(body.phone).trim() : null;

    if (!branchName || !city || !address) {
      throw new BadRequestException('branchName, city and address are required.');
    }
    try {
      const affected = await this.repo.updateBranch(branchId, {
        branchName,
        city,
        address,
        phone,
      });
      if (affected === 0) throw new NotFoundException('Branch not found.');
      return { branchId, branchName, city, address, phone };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async deleteBranch(branchId: number) {
    try {
      const affected = await this.repo.deleteBranch(branchId);
      if (affected === 0) throw new NotFoundException('Branch not found.');
      return { deleted: true, branchId };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  // ---------------- VEHICLES ----------------

  listVehicles() {
    return this.repo.findAllVehicles();
  }

  async createVehicle(body: any) {
    const plateNo = String(body?.plateNo ?? '').trim().toUpperCase();
    const vehicleType = String(body?.vehicleType ?? '').trim().toUpperCase();
    const branchId = Number(body?.branchId);

    if (
      !plateNo ||
      !VALID_VEHICLE_TYPES.includes(vehicleType) ||
      !Number.isInteger(branchId)
    ) {
      throw new BadRequestException(
        'Valid plateNo, vehicleType (VAN|TRUCK|MOTORCYCLE) and branchId are required.',
      );
    }
    try {
      return await this.repo.createVehicle({ plateNo, vehicleType, branchId });
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async updateVehicle(vehicleId: number, body: any) {
    const plateNo = String(body?.plateNo ?? '').trim().toUpperCase();
    const vehicleType = String(body?.vehicleType ?? '').trim().toUpperCase();
    const branchId = Number(body?.branchId);

    if (
      !plateNo ||
      !VALID_VEHICLE_TYPES.includes(vehicleType) ||
      !Number.isInteger(branchId)
    ) {
      throw new BadRequestException(
        'Valid plateNo, vehicleType (VAN|TRUCK|MOTORCYCLE) and branchId are required.',
      );
    }
    try {
      const affected = await this.repo.updateVehicle(vehicleId, {
        plateNo,
        vehicleType,
        branchId,
      });
      if (affected === 0) throw new NotFoundException('Vehicle not found.');
      return { vehicleId, plateNo, vehicleType, branchId };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async deleteVehicle(vehicleId: number) {
    try {
      const affected = await this.repo.deleteVehicle(vehicleId);
      if (affected === 0) throw new NotFoundException('Vehicle not found.');
      return { deleted: true, vehicleId };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  // ---------------- COURIERS ----------------

  listCouriers() {
    return this.repo.findAllCouriers();
  }

  async createCourier(body: any) {
    const fullName = String(body?.fullName ?? '').trim();
    const phone = String(body?.phone ?? '').trim();
    const branchId = Number(body?.branchId);
    const vehicleId =
      body?.vehicleId === null ||
      body?.vehicleId === undefined ||
      body?.vehicleId === ''
        ? null
        : Number(body.vehicleId);
    const isActive = body?.isActive === 'N' ? 'N' : 'Y';

    if (
      !fullName ||
      !phone ||
      !Number.isInteger(branchId) ||
      (vehicleId !== null && !Number.isInteger(vehicleId))
    ) {
      throw new BadRequestException(
        'fullName, phone and valid branchId are required.',
      );
    }
    try {
      return await this.repo.createCourier({
        fullName,
        phone,
        branchId,
        vehicleId,
        isActive,
      });
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async updateCourier(courierId: number, body: any) {
    const fullName = String(body?.fullName ?? '').trim();
    const phone = String(body?.phone ?? '').trim();
    const branchId = Number(body?.branchId);
    const vehicleId =
      body?.vehicleId === null ||
      body?.vehicleId === undefined ||
      body?.vehicleId === ''
        ? null
        : Number(body.vehicleId);
    const isActive = body?.isActive === 'N' ? 'N' : 'Y';

    if (
      !fullName ||
      !phone ||
      !Number.isInteger(branchId) ||
      (vehicleId !== null && !Number.isInteger(vehicleId))
    ) {
      throw new BadRequestException(
        'fullName, phone and valid branchId are required.',
      );
    }
    try {
      const affected = await this.repo.updateCourier(courierId, {
        fullName,
        phone,
        branchId,
        vehicleId,
        isActive,
      });
      if (affected === 0) throw new NotFoundException('Courier not found.');
      return { courierId, fullName, phone, branchId, vehicleId, isActive };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async deleteCourier(courierId: number) {
    try {
      const affected = await this.repo.deleteCourier(courierId);
      if (affected === 0) throw new NotFoundException('Courier not found.');
      return { deleted: true, courierId };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  // ---------------- TARIFFS (MERGE) ----------------

  listTariffs() {
    return this.repo.findAllTariffs();
  }

  async upsertTariff(body: any) {
    const tariffZone = String(body?.tariffZone ?? '').trim().toUpperCase();
    const weightMinKg = Number(body?.weightMinKg);
    const weightMaxKg = Number(body?.weightMaxKg);
    const price = Number(body?.price);

    if (
      !VALID_TARIFF_ZONES.includes(tariffZone) ||
      Number.isNaN(weightMinKg) ||
      Number.isNaN(weightMaxKg) ||
      Number.isNaN(price) ||
      weightMinKg < 0 ||
      weightMaxKg <= weightMinKg ||
      price <= 0
    ) {
      throw new BadRequestException(
        'Valid tariffZone (LOCAL|DOMESTIC), weightMinKg >= 0, weightMaxKg > weightMinKg and price > 0 are required.',
      );
    }
    try {
      await this.repo.upsertTariff({ tariffZone, weightMinKg, weightMaxKg, price });
      return { merged: true, tariffZone, weightMinKg, weightMaxKg, price };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  // ---------------- REPORTS ----------------

  getShipmentsPerBranch() {
    return this.repo.getShipmentsPerBranchReport();
  }

  getDelayedShipments() {
    return this.repo.getDelayedShipmentsReport();
  }

  getCourierPerformance() {
    return this.repo.getCourierPerformanceReport();
  }

  getMonthlyRevenue() {
    return this.repo.getMonthlyRevenueReport();
  }

  // ---------------- RUNTIME DDL ----------------

  getDdlStatus() {
    return this.repo.getDdlStatus();
  }

  async createReportView(body: any) {
    const name = String(body?.name ?? '').trim().toLowerCase();
    if (!REPORT_VIEW_DEFINITIONS[name]) {
      throw new BadRequestException(
        `Invalid view name. Allowed views: ${Object.keys(REPORT_VIEW_DEFINITIONS).join(', ')}`,
      );
    }
    try {
      await this.repo.createReportView(name);
      return { created: true, viewName: name };
    } catch (err) {
      this.handleOracleError(err);
    }
  }

  async dropReportView(rawName: string) {
    const name = String(rawName ?? '').trim().toLowerCase();
    if (!REPORT_VIEW_DEFINITIONS[name]) {
      throw new BadRequestException(
        `Invalid view name. Allowed views: ${Object.keys(REPORT_VIEW_DEFINITIONS).join(', ')}`,
      );
    }
    const exists = await this.repo.viewExists(name);
    if (!exists) {
      throw new NotFoundException(`View '${name}' does not exist.`);
    }
    await this.repo.dropReportView(name);
    return { dropped: true, viewName: name };
  }

  async previewReportView(rawName: string) {
    const name = String(rawName ?? '').trim().toLowerCase();
    if (!REPORT_VIEW_DEFINITIONS[name]) {
      throw new BadRequestException(
        `Invalid view name. Allowed views: ${Object.keys(REPORT_VIEW_DEFINITIONS).join(', ')}`,
      );
    }
    const exists = await this.repo.viewExists(name);
    if (!exists) {
      throw new NotFoundException(`View '${name}' does not exist.`);
    }
    return this.repo.previewReportView(name);
  }

  async previewArchiveTable(rawYear: string) {
    const year = parseInt(String(rawYear ?? ''), 10);
    if (Number.isNaN(year) || year < 2000 || year > 2100) {
      throw new BadRequestException('year must be an integer between 2000 and 2100.');
    }
    const tableName = `shipment_archive_${year}`;
    const exists = await this.repo.tableExists(tableName);
    if (!exists) {
      throw new NotFoundException(`Archive table '${tableName.toUpperCase()}' does not exist.`);
    }
    return this.repo.previewArchiveTable(year);
  }

  async archiveShipments(body: any) {
    const year = parseInt(String(body?.year ?? ''), 10);
    if (Number.isNaN(year) || year < 2000 || year > 2100) {
      throw new BadRequestException(
        'year must be an integer between 2000 and 2100.',
      );
    }
    const tableName = `shipment_archive_${year}`;
    const exists = await this.repo.tableExists(tableName);
    if (!exists) {
      await this.repo.createArchiveTable(year);
    }
    const archivedCount =
      await this.repo.archiveDeliveredShipmentsInTransaction(year);
    return {
      year,
      archiveTable: tableName.toUpperCase(),
      tableCreated: !exists,
      archivedCount,
    };
  }

  async createRuntimeIndex(body: any) {
    const name = String(body?.name ?? '').trim().toLowerCase();
    if (!RUNTIME_INDEX_DEFINITIONS[name]) {
      throw new BadRequestException(
        `Invalid index name. Allowed indexes: ${Object.keys(RUNTIME_INDEX_DEFINITIONS).join(', ')}`,
      );
    }
    const exists = await this.repo.indexExists(name);
    if (exists) {
      throw new ConflictException(`Index '${name}' already exists.`);
    }
    try {
      await this.repo.createRuntimeIndex(name);
      return { created: true, indexName: name };
    } catch (err) {
      this.handleOracleError(err);
    }
  }
}
