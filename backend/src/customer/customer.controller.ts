import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CustomerService, CreateShipmentBody } from './customer.service';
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

  @Delete('shipments/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ROLES.CUSTOMER)
  cancelShipment(@Req() req: any, @Param('id') id: string) {
    return this.customerService.cancelShipment(req.user.userId, id);
  }
}
