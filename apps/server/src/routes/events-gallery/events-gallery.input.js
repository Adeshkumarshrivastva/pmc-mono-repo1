import z from 'zod';
export const reorderEventsGalleryInput = z.object({
    order: z.array(z.string()).min(1),
});
