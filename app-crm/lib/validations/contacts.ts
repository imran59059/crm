import { z } from 'zod'

export const createContactSchema = z.object({
    first_name: z.string().min(1, 'First name is required').max(100),
    last_name: z.string().min(1, 'Last name is required').max(100),
    email: z.string().email('Invalid email address'),
    phone: z.string().max(50).optional().or(z.literal('')),
    position: z.string().max(100).optional().or(z.literal('')),
    customer_id: z.string().uuid().optional().or(z.literal('')),
    is_vip: z.boolean().optional(),
    list_ids: z.array(z.string().uuid()).optional(),
})

export type CreateContactFormData = z.infer<typeof createContactSchema>
