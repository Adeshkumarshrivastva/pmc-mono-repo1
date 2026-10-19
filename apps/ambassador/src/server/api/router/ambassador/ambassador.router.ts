import { adminProcedure, ambassadorProcedure, router } from '../../trpc'
import { createResultInput, patientFormSchema } from './ambassador.input'
import {
  createPatient,
  createResult,
  getAllPatients,
  getPatients,
} from './ambassador.service'

export const ambassadorRouter = router({
  createPatient: ambassadorProcedure
    .input(patientFormSchema)
    .mutation(({ input }) => createPatient(input)),
  createResult: ambassadorProcedure
    .input(createResultInput)
    .mutation(({ input }) => createResult(input)),
  getPatients: ambassadorProcedure.query(({ ctx: { session } }) =>
    getPatients(session.user.id),
  ),
  getAllPatients: adminProcedure.query(() => getAllPatients()),
})
