export type HairAssignedRow = {
  id: string
  appointmentId?: string | null
  weightInGrams: number
  soldFor: number
  profit: number
  pricePerGram: number
  soldAt?: string | Date
  client?: { id: string; name: string } | null
  hairOrder?: { id: string; uid: number } | null
}
