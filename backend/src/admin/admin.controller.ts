import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // ---------------- BRANCHES ----------------

  @Get('branches')
  listBranches() {
    return this.adminService.listBranches();
  }

  @Post('branches')
  createBranch(@Body() body: any) {
    return this.adminService.createBranch(body);
  }

  @Put('branches/:id')
  updateBranch(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.adminService.updateBranch(id, body);
  }

  @Delete('branches/:id')
  deleteBranch(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteBranch(id);
  }

  // ---------------- VEHICLES ----------------

  @Get('vehicles')
  listVehicles() {
    return this.adminService.listVehicles();
  }

  @Post('vehicles')
  createVehicle(@Body() body: any) {
    return this.adminService.createVehicle(body);
  }

  @Put('vehicles/:id')
  updateVehicle(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.adminService.updateVehicle(id, body);
  }

  @Delete('vehicles/:id')
  deleteVehicle(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteVehicle(id);
  }

  // ---------------- COURIERS ----------------

  @Get('couriers')
  listCouriers() {
    return this.adminService.listCouriers();
  }

  @Post('couriers')
  createCourier(@Body() body: any) {
    return this.adminService.createCourier(body);
  }

  @Put('couriers/:id')
  updateCourier(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.adminService.updateCourier(id, body);
  }

  @Delete('couriers/:id')
  deleteCourier(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteCourier(id);
  }

  // ---------------- TARIFFS (MERGE) ----------------

  @Get('tariffs')
  listTariffs() {
    return this.adminService.listTariffs();
  }

  @Put('tariffs')
  upsertTariff(@Body() body: any) {
    return this.adminService.upsertTariff(body);
  }

  // ---------------- REPORTS (DQL) ----------------

  @Get('reports/shipments-per-branch')
  getShipmentsPerBranch() {
    return this.adminService.getShipmentsPerBranch();
  }

  @Get('reports/delayed')
  getDelayedShipments() {
    return this.adminService.getDelayedShipments();
  }

  @Get('reports/courier-performance')
  getCourierPerformance() {
    return this.adminService.getCourierPerformance();
  }

  @Get('reports/monthly-revenue')
  getMonthlyRevenue() {
    return this.adminService.getMonthlyRevenue();
  }

  // ---------------- RUNTIME DDL ----------------

  @Get('ddl/status')
  getDdlStatus() {
    return this.adminService.getDdlStatus();
  }

  @Post('ddl/report-view')
  createReportView(@Body() body: any) {
    return this.adminService.createReportView(body);
  }

  @Delete('ddl/report-view/:name')
  dropReportView(@Param('name') name: string) {
    return this.adminService.dropReportView(name);
  }

  @Get('ddl/report-view/:name/preview')
  previewReportView(@Param('name') name: string) {
    return this.adminService.previewReportView(name);
  }

  @Post('ddl/archive')
  archiveShipments(@Body() body: any) {
    return this.adminService.archiveShipments(body);
  }

  @Get('ddl/archive/:year/preview')
  previewArchiveTable(@Param('year') year: string) {
    return this.adminService.previewArchiveTable(year);
  }

  @Post('ddl/index')
  createRuntimeIndex(@Body() body: any) {
    return this.adminService.createRuntimeIndex(body);
  }
}
