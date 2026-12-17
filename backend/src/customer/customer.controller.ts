import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  CustomerService,
  CreateShipmentBody,
  UpdateProfileBody,
  ChangePasswordBody,
} from './customer.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ROLES } from '../common/constants';

@Controller()
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Get('branches')
  listBranches() {
    return this.customerService.listBranches();
  }

  @Get('tariffs/quote')
  getTariffQuote(
    @Query('originBranchId') originBranchId?: string,
    @Query('receiverCity') receiverCity?: string,
    @Query('weightKg') weightKg?: string,
  ) {
    return this.customerService.getTariffQuote({
      originBranchId,
      receiverCity,
      weightKg,
    });
  }

  @Get('track/:trackingNo')
  trackShipment(@Param('trackingNo') trackingNo: string) {
    return this.customerService.trackShipment(trackingNo);
  }

  @Post('shipments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  createShipment(@Req() req: any, @Body() body: CreateShipmentBody) {
    return this.customerService.createShipment(req.user.userId, body);
  }

  @Get('shipments/my')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  listMyShipments(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.customerService.listMyShipments(req.user.userId, {
      status,
      from,
      to,
    });
  }

  @Get('shipments/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  getMyShipmentDetail(@Req() req: any, @Param('id') id: string) {
    return this.customerService.getMyShipmentDetail(req.user.userId, id);
  }

  @Delete('shipments/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  cancelShipment(@Req() req: any, @Param('id') id: string) {
    return this.customerService.cancelShipment(req.user.userId, id);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  getProfile(@Req() req: any) {
    return this.customerService.getProfile(req.user.userId);
  }

  @Put('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  updateProfile(@Req() req: any, @Body() body: UpdateProfileBody) {
    return this.customerService.updateProfile(req.user.userId, body);
  }

  @Put('profile/password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  changePassword(@Req() req: any, @Body() body: ChangePasswordBody) {
    return this.customerService.changePassword(req.user.userId, body);
  }
}
