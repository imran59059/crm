import { z } from 'zod'

export const createCustomerSchema = z.object({
    name: z.string().min(1, 'Customer name is required').max(100),
    industry: z.string().max(100).optional().or(z.literal('')),
    website: z.string().regex(/^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/, 'Invalid website URL').optional().or(z.literal('')),
    employees: z.number().int().min(0).optional(),
    revenue: z.number().min(0).optional(),
    address: z.string().max(255).optional().or(z.literal('')),
    city: z.string().max(100).optional().or(z.literal('')),
    country: z.string().max(100).optional().or(z.literal('')),
})

export type CreateCustomerFormData = z.infer<typeof createCustomerSchema>
