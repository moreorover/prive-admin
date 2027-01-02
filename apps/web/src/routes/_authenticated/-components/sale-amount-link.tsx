import { Link } from "@tanstack/react-router"

import { formatMinor } from "@/lib/currency"

export function SaleAmountLink({ sale }: { sale: { id: string; soldFor: number } }) {
  const amount = formatMinor(sale.soldFor, "EUR")
  return (
    <Link
      data-row-action=""
      to="/hair-sales/$hairSaleId"
      params={{ hairSaleId: sale.id }}
      aria-label={`View hair sale for ${amount}`}
    >
      {amount}
    </Link>
  )
}
