import {
  adminProcedure,
  enrollmentProcedure,
  publicProcedure,
  router,
} from '../../trpc'
import { z } from 'zod'
import {
  approveEnrollmentInput,
  approvePatientInput,
  createEnrollmentInput,
  fetchEnrollmentFormByIdInput,
  getEnrollmentInput,
  queryInput,
  queryResponseInput,
  rejectEnrollmentInput,
  rejectPatientInput,
  updateEnrollmentInput,
} from './enrollment.input'
import {
  approveEnrollment,
  createEnrollment,
  deleteEnrollment,
  getEnrollment,
  getEnrollmentForAdmin,
  createEnrollmentQueryForm,
  createQueryResponse,
  rejectEnrollment,
  updateEnrollment,
  fetchEnrollmentFormById,
  enrollmentLogout,
  getCurrentEnrollment,
  getAllEnrollments,
  rejectPatient,
  approvePatient,
  getApprovedAmbassadors,
  getEnrollmentStatusByMobile,
} from './enrollment.service'

export const enrollmentRouter = router({
  getEnrollment: enrollmentProcedure
    .input(getEnrollmentInput)
    .query(({ input, ctx: { enrollmentId } }) =>
      getEnrollment(input, enrollmentId),
    ),
  getEnrollmentForAdmin: adminProcedure
    .input(getEnrollmentInput)
    .query(({ input }) => getEnrollmentForAdmin(input)),
  createEnrollment: publicProcedure
    .input(createEnrollmentInput)
    .mutation(({ input }) => createEnrollment(input)),
  updateEnrollment: enrollmentProcedure
    .input(updateEnrollmentInput)
    .mutation(({ input, ctx: { enrollmentId } }) =>
      updateEnrollment(input, enrollmentId),
    ),
  deleteEnrollment: enrollmentProcedure.mutation(({ ctx: { enrollmentId } }) =>
    deleteEnrollment(enrollmentId),
  ),
  adminDeleteEnrollment: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input }) => deleteEnrollment(input.id)),
  approveEnrollment: adminProcedure
    .input(approveEnrollmentInput)
    .mutation(({ input }) => approveEnrollment(input)),
  rejectEnrollment: adminProcedure
    .input(rejectEnrollmentInput)
    .mutation(({ input }) => rejectEnrollment(input)),
  createQueryResponse: enrollmentProcedure
    .input(queryResponseInput)
    .mutation(({ input }) => createQueryResponse(input)),
  getAllEnrollments: adminProcedure.query(() => getAllEnrollments()),
  getApprovedAmbassadors: publicProcedure.query(() => getApprovedAmbassadors()),
  createEnrollmentQueryForm: adminProcedure
    .input(queryInput)
    .mutation(({ input }) => createEnrollmentQueryForm(input)),
  fetchEnrollmentFormById: adminProcedure
    .input(fetchEnrollmentFormByIdInput)
    .query(({ input }) => fetchEnrollmentFormById(input)),
  enrollmentLogout: enrollmentProcedure.mutation(() => enrollmentLogout()),
  getCurrentEnrollment: enrollmentProcedure.query(({ ctx: { enrollmentId } }) =>
    getCurrentEnrollment(enrollmentId),
  ),
  rejectPatient: adminProcedure
    .input(rejectPatientInput)
    .mutation(({ input }) => rejectPatient(input)),
  approvePatient: adminProcedure
    .input(approvePatientInput)
    .mutation(({ input }) => approvePatient(input)),
  getStatusByMobile: publicProcedure
    .input(z.object({ mobileNumber: z.string() }))
    .query(({ input }) => getEnrollmentStatusByMobile(input.mobileNumber)),
})
