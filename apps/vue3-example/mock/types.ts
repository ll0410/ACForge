export type MockOrderStatus = 'pending' | 'paid' | 'shipped' | 'cancelled'

export interface MockOrder {
  id: string
  customer: string
  amount: number
  status: MockOrderStatus
  createdAt: string
}

export interface MockUser {
  id: string
  name: string
  permissions: string[]
}
