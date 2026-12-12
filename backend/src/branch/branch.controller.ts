import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ROLES } from '../common/constants';
import { BranchService } from './branch.service';

@Controller('branch')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ROLES.STAFF)
export class BranchController {
  constructor(private readonly branchService: BranchService) {}

  @Get('shipments')
  getShipments(
    @Req() req: { user: { userId: number; branchId: number | null } },
    @Query('q') q?: string,
    @Query('status') status?: string,
  ) {
    return this.branchService.getShipments(req.user.branchId, q, status);
  }

  @Get('couriers')
  getCouriers(
    @Req() req: { user: { userId: number; branchId: number | null } },
  ) {
    return this.branchService.getCouriers(req.user.branchId);
  }

  @Patch('shipments/:id/courier')
  assignCourier(
    @Req() req: { user: { userId: number; branchId: number | null } },
    @Param('id') id: string,
    @Body() body: { courierId?: number },
  ) {
    return this.branchService.assignCourier(req.user.branchId, Number(id), body);
  }

  @Patch('shipments/:id/status')
  updateStatus(
    @Req() req: { user: { userId: number; branchId: number | null } },
    @Param('id') id: string,
    @Body() body: { status?: string; note?: string; receivedByName?: string },
  ) {
    return this.branchService.updateStatus(
      req.user.userId,
      req.user.branchId,
      Number(id),
      body,
    );
  }
}
