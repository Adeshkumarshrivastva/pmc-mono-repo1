import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import z from 'zod'
import type { HonoContext } from '../../lib/context'
import { authMiddleware, limitAssistantToBilling, requirePermission } from '../../middleware/auth.middleware'
import {
  addPrescriptionPhotosInput,
  attachPaymentInput,
  billManualPaymentInput,
  createBillInput,
  createPatientInput,
  createPrescriptionInput,
  dayLogQuery,
  listBillsQuery,
  listOldRecordsQuery,
  oldRecordInput,
  reorderOldRecordsInput,
  listPatientsQuery,
  listPrescriptionsQuery,
  cardSettleInput,
  counterCollectInput,
  razorpayOrderInput,
  razorpayVerifyInput,
  upiQrInput,
  reportsQuery,
  sendPrescriptionInput,
  serviceInput,
  updateBillInput,
  updatePatientInput,
  updateProfileInput,
  updateServiceInput,
} from './billing.input'
import {
  createPatient,
  getClinicPatient,
  getClinicPatientBookings,
  listClinicPatients,
  updateClinicPatient,
} from './patients.service'
import {
  createBillingService,
  deleteBillingService,
  getProfile,
  listBillingServices,
  listDoctors,
  updateBillingService,
  updateProfile,
} from './catalog.service'
import {
  cancelPendingPayment,
  confirmUpiPayment,
  createCardPayment,
  createRazorpayOrder,
  createUpiQrPayment,
  settleCardPayment,
  syncRazorpayPayment,
  verifyRazorpayPayment,
} from './payments.service'
import {
  attachPaymentToBill,
  createBill,
  deleteBill,
  downloadBillPdf,
  getBill,
  listBills,
  recordManualPayment,
  shareBill,
  updateBill,
} from './bills.service'
import { addPrescriptionPhotos, createPrescription, deletePrescription, sharePrescription, downloadPrescriptionPdf, getPrescription, listPrescriptions } from './prescriptions.service'
import { createOldRecord, listOldRecords, reorderOldRecords, updateOldRecord } from './old-records.service'
import { getBillingReports, getBillingSummary, getDayLog } from './reports.service'

const idParam = zValidator('param', z.object({ id: z.string().min(1) }))

// The billing desk is for reception staff only.
export const billingApp = new Hono<{ Variables: HonoContext }>()
  .use(authMiddleware, requirePermission(['RECEPTION']), limitAssistantToBilling)

  .get('/summary', (c) => getBillingSummary(c))
  .get('/reports', zValidator('query', reportsQuery), (c) => getBillingReports(c, c.req.valid('query').year))
  .get('/day-log', zValidator('query', dayLogQuery), (c) => getDayLog(c, c.req.valid('query').days))

  .get('/patients', zValidator('query', listPatientsQuery), (c) => listClinicPatients(c, c.req.valid('query')))
  .post('/patients', zValidator('json', createPatientInput), (c) => createPatient(c, c.req.valid('json')))
  .get('/patients/:id', idParam, (c) => getClinicPatient(c, c.req.valid('param').id))
  .get('/patients/:id/bookings', idParam, (c) => getClinicPatientBookings(c, c.req.valid('param').id))
  .patch('/patients/:id', idParam, zValidator('json', updatePatientInput), (c) =>
    updateClinicPatient(c, c.req.valid('param').id, c.req.valid('json')),
  )

  .get('/services', zValidator('query', z.object({ search: z.string().trim().optional() })), (c) =>
    listBillingServices(c, c.req.valid('query').search),
  )
  .post('/services', zValidator('json', serviceInput), (c) => createBillingService(c, c.req.valid('json')))
  .patch('/services/:id', idParam, zValidator('json', updateServiceInput), (c) =>
    updateBillingService(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .delete('/services/:id', idParam, (c) => deleteBillingService(c, c.req.valid('param').id))

  .get('/profile', (c) => getProfile(c))
  .patch('/profile', zValidator('json', updateProfileInput), (c) => updateProfile(c, c.req.valid('json')))
  .get('/doctors', (c) => listDoctors(c))

  .post('/payments/upi-qr', zValidator('json', upiQrInput), (c) => createUpiQrPayment(c, c.req.valid('json')))
  .post('/payments/card', zValidator('json', counterCollectInput), (c) => createCardPayment(c, c.req.valid('json')))
  .post('/payments/:id/confirm', idParam, (c) => confirmUpiPayment(c, c.req.valid('param').id))
  .post('/payments/:id/card-settle', idParam, zValidator('json', cardSettleInput), (c) =>
    settleCardPayment(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .post('/payments/:id/cancel', idParam, (c) => cancelPendingPayment(c, c.req.valid('param').id))
  .post('/payments/razorpay-order', zValidator('json', razorpayOrderInput), (c) =>
    createRazorpayOrder(c, c.req.valid('json')),
  )
  .post('/payments/:id/razorpay-verify', idParam, zValidator('json', razorpayVerifyInput), (c) =>
    verifyRazorpayPayment(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .post('/payments/:id/razorpay-sync', idParam, (c) => syncRazorpayPayment(c, c.req.valid('param').id))

  .get('/bills', zValidator('query', listBillsQuery), (c) => listBills(c, c.req.valid('query')))
  .post('/bills', zValidator('json', createBillInput), (c) => createBill(c, c.req.valid('json')))
  .get('/bills/:id', idParam, (c) => getBill(c, c.req.valid('param').id))
  .get('/bills/:id/pdf', idParam, (c) => downloadBillPdf(c, c.req.valid('param').id))
  .post('/bills/:id/share', idParam, (c) => shareBill(c, c.req.valid('param').id))
  .patch('/bills/:id', idParam, zValidator('json', updateBillInput), (c) =>
    updateBill(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .delete('/bills/:id', idParam, (c) => deleteBill(c, c.req.valid('param').id))
  .post('/bills/:id/payments', idParam, zValidator('json', attachPaymentInput), (c) =>
    attachPaymentToBill(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .post('/bills/:id/payments/manual', idParam, zValidator('json', billManualPaymentInput), (c) =>
    recordManualPayment(c, c.req.valid('param').id, c.req.valid('json')),
  )

  .get('/prescriptions', zValidator('query', listPrescriptionsQuery), (c) => listPrescriptions(c, c.req.valid('query')))
  .post('/prescriptions', zValidator('json', createPrescriptionInput), (c) =>
    createPrescription(c, c.req.valid('json')),
  )
  .post('/prescriptions/:id/photos', idParam, zValidator('json', addPrescriptionPhotosInput), (c) =>
    addPrescriptionPhotos(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .post('/prescriptions/:id/share', idParam, zValidator('json', sendPrescriptionInput), (c) =>
    sharePrescription(c, c.req.valid('param').id, c.req.valid('json')),
  )
  .get('/prescriptions/:id/pdf', idParam, (c) => downloadPrescriptionPdf(c, c.req.valid('param').id))
  .get('/prescriptions/:id', idParam, (c) => getPrescription(c, c.req.valid('param').id))
  .delete('/prescriptions/:id', idParam, (c) => deletePrescription(c, c.req.valid('param').id))

  .get('/old-records', zValidator('query', listOldRecordsQuery), (c) => listOldRecords(c, c.req.valid('query')))
  .post('/old-records', zValidator('json', oldRecordInput), (c) => createOldRecord(c, c.req.valid('json')))
  .post('/old-records/reorder', zValidator('json', reorderOldRecordsInput), (c) =>
    reorderOldRecords(c, c.req.valid('json')),
  )
  .patch('/old-records/:id', idParam, zValidator('json', oldRecordInput), (c) =>
    updateOldRecord(c, c.req.valid('param').id, c.req.valid('json')),
  )
