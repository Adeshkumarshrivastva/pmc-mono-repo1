import z from 'zod';
export const initiatePatientAuthInput = z.object({
    phoneNumber: z.string(),
});
export const verifyPatientInput = z.object({
    otp: z.string(),
});
