import { Inject, Injectable, OnModuleInit } from '@nestjs/common'
import { endOfDay, startOfDay } from 'date-fns'
import { AppointmentStatus, PrismaClient } from '@prisma/client'
import { Services } from 'src/config/services'
import { ClientProxy, RpcException } from '@nestjs/microservices'
import { catchError, firstValueFrom } from 'rxjs'
import { NotFoundRpcException } from 'src/common/exceptions/not-found.exception'
import { PrismaRpcException } from 'src/common/exceptions/prisma.exception'
import { InternalServerErrorRpcException } from 'src/common/exceptions/internal-error.exception'

import { AppointmentQueryDto } from './dto/appointment-query.dto'
import { UpdateAppointmentDto } from './dto/update-appointment.dto'
import { CreateAppointmentDto } from './dto/create-appointment.dto'

@Injectable()
export class AppointmentsService extends PrismaClient implements OnModuleInit {
  constructor(
    @Inject(Services.USERS_MS) private readonly usersService: ClientProxy,
  ) {
    super()
  }
  async onModuleInit() {
    await this.$connect()
  }
  async create(createAppointmentDto: CreateAppointmentDto) {
    const { customerId, barberId } = createAppointmentDto

    const Customer = await firstValueFrom(
      this.usersService
        .send('get-customer-by-id', {
          customerId,
        })
        .pipe(
          catchError((e) => {
            throw new RpcException(e)
          }),
        ),
    )

    const { Barber } = await firstValueFrom(
      this.usersService
        .send('get-barber-by-id', {
          barberId,
        })
        .pipe(
          catchError((e) => {
            throw new RpcException(e)
          }),
        ),
    )

    if (!Customer.isActive)
      throw new NotFoundRpcException('El cliente no esta habilitado')

    if (!Barber.isActive)
      throw new NotFoundRpcException('El barbero no esta habilitado')

    const newAppointment = await this.appointment.create({
      data: createAppointmentDto,
    })
    return newAppointment
  }

  async findAll({
    limit,
    page,
    from_date,
    status,
    to_date,
  }: AppointmentQueryDto) {
    const pages = page || 1
    const skip = (pages - 1) * limit
    return await this.appointment.findMany({
      where: {
        scheduledAt: {
          ...(from_date ? { gte: from_date } : {}),
          ...(to_date ? { lte: to_date } : {}),
        },
        ...(status ? { status: status } : {}),
        isArchived: false,
      },
      take: limit,
      skip: skip,
    })
  }

  async findOne(id: number) {
    const appointment = await this.appointment.findFirst({
      where: {
        id,
        isArchived: false,
      },
    })
    if (!appointment) throw new NotFoundRpcException('No se encontro la cita')
    return appointment
  }

  async update(id: number, updateAppointmentDto: UpdateAppointmentDto) {
    try {
      const updatedAppointment = await this.appointment.update({
        where: {
          id,
          isArchived: false,
        },
        data: updateAppointmentDto,
      })
      return updatedAppointment
    } catch (error) {
      if (error.code) {
        throw new PrismaRpcException(error)
      }

      throw new InternalServerErrorRpcException(
        `Error al actualizar el administrador`,
      )
    }
  }

  async remove(id: number) {
    try {
      const arhivedAppointment = await this.appointment.update({
        where: {
          id,
        },
        data: {
          isArchived: true,
        },
      })
      if (arhivedAppointment)
        return { message: `La cita con el ID ${id} fue archivada` }
    } catch (error) {
      if (error.code) {
        throw new PrismaRpcException(error)
      }

      throw new InternalServerErrorRpcException(
        `Error al actualizar el administrador`,
      )
    }
  }

  async findAppointmentsByDay(date: Date) {
    const start = startOfDay(date)
    const end = endOfDay(date)
    const appointments = await this.appointment.findMany({
      where: {
        scheduledAt: {
          gte: start,
          lt: end,
        },
        isArchived: false,
      },
    })
    return appointments
  }

  async findAppointmentsToday() {
    const now = new Date()

    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    )

    const tomorrow = new Date(today)
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)

    const appointments = await this.appointment.findMany({
      where: {
        scheduledAt: {
          gte: today,
          lt: tomorrow,
        },
        isArchived: false,
      },
    })
    return appointments
  }

  async findAppointmentsByBarber(id: number, date?: Date) {
    const start = date ? startOfDay(date) : null
    const end = date ? endOfDay(date) : null
    const appointments = await this.appointment.findMany({
      where: {
        barberId: id,
        scheduledAt: {
          ...(start ? { gte: start } : {}),
          ...(end ? { lt: end } : {}),
        },
        isArchived: false,
      },
    })

    return appointments
  }

  async findAppointmentsByCustomer(id: number, date?: Date) {
    const start = date ? startOfDay(date) : null
    const end = date ? endOfDay(date) : null
    const appointments = await this.appointment.findMany({
      where: {
        customerId: id,
        isArchived: false,
        scheduledAt: {
          ...(start ? { gte: start } : {}),
          ...(end ? { lt: end } : {}),
        },
      },
    })

    return appointments
  }

  async updateStatus(id: number, status: AppointmentStatus) {
    try {
      const updatedAppointment = await this.appointment.update({
        where: {
          id,
          isArchived: false,
        },
        data: {
          status,
        },
      })
      return updatedAppointment
    } catch (error) {
      if (error.code) {
        throw new PrismaRpcException(error)
      }

      throw new InternalServerErrorRpcException(
        `Error al actualizar el administrador`,
      )
    }
  }
}
