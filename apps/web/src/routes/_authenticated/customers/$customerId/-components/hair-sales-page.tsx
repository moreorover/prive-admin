import { IconPlus } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"

import type { HairAssignedRow } from "@/components/hair-assigned/row"

import { EmptyState } from "@/components/page-state"
import { formatMinor } from "@/lib/currency"

import { HAIR_SALES_PAGE_SIZE, useHairSalesData } from "../-data/hair-sales-data"
import { SearchBox, Pages } from "../../-components/customer-controls"
import { Editor, ConfirmDelete } from "../../-components/customer-dialogs"
import { HairForm } from "../../../-components/hair-sale-form"
import { HairSaleRow } from "../../../-components/hair-sale-row"

type HairSalesData = Omit<ReturnType<typeof useHairSalesData>, "entries">

export function HairSalesPage({
  customerId,
  error,
  searchValue,
  data,
  hairCreateOpen,
  hairEditItem,
  hairDeleteItem,
  createPending,
  updatePending,
  deletePending,
  onHairCreateOpenChange,
  onHairEditItemChange,
  onHairDeleteItemChange,
  onSearchChange,
  onPageChange,
  onCreate,
  onUpdate,
  onDelete,
}: {
  error?: string
  customerId: string
  searchValue: string
  data: HairSalesData
  hairCreateOpen: boolean
  hairEditItem: HairAssignedRow | null
  hairDeleteItem: HairAssignedRow | null
  createPending: boolean
  updatePending: boolean
  deletePending: boolean
  onHairCreateOpenChange: (open: boolean) => void
  onHairEditItemChange: (item: HairAssignedRow | null) => void
  onHairDeleteItemChange: (item: HairAssignedRow | null) => void
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
  onCreate: (values: { hairOrderId: string; clientId: string; appointmentId: null }) => void
  onUpdate: (values: { id: string; soldAt?: Date; weightInGrams: number; soldFor: number }) => void
  onDelete: (id: string) => void
}) {
  const close = () => (hairCreateOpen ? onHairCreateOpenChange(false) : onHairEditItemChange(null))
  const pending = createPending || updatePending
  return (
    <>
      <div className="customerTools">
        <SearchBox placeholder="Search" resource="hair sales" value={searchValue} change={onSearchChange} />
        <Button className="primary" onClick={() => onHairCreateOpenChange(true)}>
          <IconPlus size={15} />
          New hair sale
        </Button>
      </div>
      <div className="records">
        {data.hairAssigned.map((row) => (
          <HairSaleRow
            key={row.id}
            row={row}
            onHairEditItemChange={onHairEditItemChange}
            onHairDeleteItemChange={onHairDeleteItemChange}
          />
        ))}
        {!data.hairAssigned.length && (
          <EmptyState>{searchValue.trim() ? "No hair sales match your search." : "No hair sales yet."}</EmptyState>
        )}
      </div>
      <Pages count={data.totalCount} page={data.clampedPage} size={HAIR_SALES_PAGE_SIZE} change={onPageChange} />
      {(hairCreateOpen || hairEditItem) && (
        <Editor
          title={hairCreateOpen ? "New hair sale" : "Edit hair sale"}
          description={hairEditItem?.appointmentId ? "Appointment sale" : "Individual sale"}
          pending={pending}
          error={error}
          close={close}
        >
          <HairForm
            row={hairEditItem}
            individual={!!hairEditItem && !hairEditItem.appointmentId}
            detailData={data}
            pending={pending}
            onCreate={(hairOrderId) => onCreate({ hairOrderId, appointmentId: null, clientId: customerId })}
            onUpdateHairAssigned={onUpdate}
            close={close}
          />
        </Editor>
      )}
      {hairDeleteItem && (
        <ConfirmDelete
          title="Delete hair sale"
          description={
            hairDeleteItem.weightInGrams +
            " g · " +
            formatMinor(hairDeleteItem.soldFor, "EUR") +
            ". This cannot be undone."
          }
          pending={deletePending}
          error={error}
          close={() => onHairDeleteItemChange(null)}
          remove={() => onDelete(hairDeleteItem.id)}
        />
      )}
    </>
  )
}
