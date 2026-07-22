export interface Tenant {
  id: string
  name: string
  subdomain: string
  plan: string
  status: string
  credit_balance?: number
}
