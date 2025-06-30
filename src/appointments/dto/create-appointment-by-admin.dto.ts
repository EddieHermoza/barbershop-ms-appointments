import { Type } from 'class-transformer'
import { IsDate, IsInt, IsOptional, IsString } from 'class-validator'

export class CreateAppointmentByAdminDto {
  @Type(() => Date)
  @IsDate()
  scheduledAt: Date

  @IsString()
  customerName: string

  @Type(() => Number)
  @IsInt()
  barberId: number

  @Type(() => Number)
  @IsInt()
  serviceId: number

  @IsOptional()
  @IsString()
  notes: string
}
