import { AppointmentStatus } from '@prisma/client'
import { Type } from 'class-transformer'
import { IsDate, IsEnum, IsInt, IsOptional, IsString } from 'class-validator'

export class CreateAppointmentDto {
  @Type(() => Date)
  @IsDate()
  scheduledAt: Date

  @Type(() => Number)
  @IsInt()
  customerId: number

  @Type(() => Number)
  @IsInt()
  barberId: number

  @Type(() => Number)
  @IsInt()
  serviceId: number

  @IsEnum(AppointmentStatus)
  status: AppointmentStatus

  @IsOptional()
  @IsString()
  notes: string
}
