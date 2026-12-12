import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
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
}
