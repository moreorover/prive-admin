import type { ReactElement, ReactNode } from "react"

import { IconDots, IconPencil, IconTrash } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { Menu, MenuTrigger, MenuContent, MenuItem } from "@ui-sdk/react/menu"
import dayjs from "dayjs"
import { createContext, useContext } from "react"

import type { CompoundTableColumnComponent } from "@/components/compound-table-helpers"

import { CompoundTable } from "@/components/compound-table"
import { EmptyState } from "@/components/page-state"
import { clickableRow } from "@/lib/clickable-row"
import { formatMinor } from "@/lib/currency"
import { Pages } from "@/routes/_authenticated/customers/-components/customer-controls"

import { coerceCashTransactionCurrency } from "./currency"

export type CashTransactionRow = {
  id: string
  amount: number
  currency: string
  createdAt: string
  description: string | null
  notes: string | null
  customerId: string
  createdById: string
  customer: { id: string; name: string }
  createdBy: { id: string; name: string }
}

type CashTransactionsTableRootProps = {
  items: CashTransactionRow[]
  children: ReactNode
}

type CashTransactionActionsProps = {
  onEdit: (item: CashTransactionRow) => void
  onDelete: (item: CashTransactionRow) => void
}

type CashTransactionPaginationProps = {
  page: number
  pageSize: number
  itemCount: number
  totalCount: number
  onChange: (page: number) => void
  label?: ReactNode
  mt?: "md"
  px?: "md"
  pb?: "md"
}

type CashTransactionColumnComponent<Props = object> = CompoundTableColumnComponent<Props>
type CashTransactionPaginationComponent = ((props: CashTransactionPaginationProps) => ReactElement) & {
  isTablePagination: true
}

type CashTransactionsTableComponent = ((props: CashTransactionsTableRootProps) => ReactElement) & {
  Date: CashTransactionColumnComponent
  Customer: CashTransactionColumnComponent
  Description: CashTransactionColumnComponent
  Amount: CashTransactionColumnComponent
  CreatedBy: CashTransactionColumnComponent
  Actions: CashTransactionColumnComponent<CashTransactionActionsProps>
  Pagination: CashTransactionPaginationComponent
}

const CashTransactionRowContext = createContext<CashTransactionRow | null>(null)

function useCashTransactionRow() {
  const row = useContext(CashTransactionRowContext)
  if (!row) throw new Error("CashTransactionsTable column must be rendered inside CashTransactionsTable")
  return row
}

function createColumn(columnKey: string, label: string, Cell: () => ReactElement): CashTransactionColumnComponent {
  const Column = (() => null) as unknown as CashTransactionColumnComponent
  Column.columnKey = columnKey
  Column.Header = () => <th>{label}</th>
  Column.Cell = Cell
  return Column
}

function createActionsColumn(): CashTransactionColumnComponent<CashTransactionActionsProps> {
  const Column = (() => null) as unknown as CashTransactionColumnComponent<CashTransactionActionsProps>
  Column.columnKey = "actions"
  Column.Header = () => <th>Actions</th>
  Column.Cell = ({ onEdit, onDelete }) => {
    const row = useCashTransactionRow()
    return (
      <td>
        <Menu>
          <MenuTrigger
            aria-label={"Actions for " + row.customer.name + " on " + dayjs(row.createdAt).format("YYYY-MM-DD")}
          >
            <IconDots size={14} />
          </MenuTrigger>

          <MenuContent align="end" sideOffset={4}>
            <MenuItem value="Update" onSelect={() => onEdit(row)}>
              {<IconPencil size={14} />}
              Update
            </MenuItem>
            <MenuItem value="Delete" onSelect={() => onDelete(row)}>
              {<IconTrash size={14} />}
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </td>
    )
  }
  return Column
}

function CashTransactionsTableRoot({ items, children }: CashTransactionsTableRootProps) {
  return (
    <CompoundTable
      items={items}
      emptyMessage={<EmptyState>No cash transactions.</EmptyState>}
      renderRow={(row, columns) => (
        <CashTransactionRowContext.Provider key={row.id} value={row}>
          <tr {...clickableRow} data-return-row={row.id}>
            {columns.map((column) => (
              <column.type.Cell key={column.type.columnKey} {...column.props} />
            ))}
          </tr>
        </CashTransactionRowContext.Provider>
      )}
    >
      {children}
    </CompoundTable>
  )
}

const TablePagination = Object.assign(
  ({ page, pageSize, totalCount, onChange, label }: CashTransactionPaginationProps) => (
    <div aria-label={typeof label === "string" ? label : "Cash transaction pages"}>
      <Pages page={page} size={pageSize} count={totalCount} change={onChange} />
    </div>
  ),
  { isTablePagination: true as const },
)

const Date = createColumn("date", "Date", () => {
  const row = useCashTransactionRow()
  return <td data-label="Date">{dayjs(row.createdAt).format("YYYY-MM-DD")}</td>
})

const Customer = createColumn("customer", "Customer", () => {
  const row = useCashTransactionRow()
  return (
    <td data-label="Customer">
      <Link data-row-action="" to="/customers/$customerId/appointments" params={{ customerId: row.customer.id }}>
        {row.customer.name}
      </Link>
    </td>
  )
})

const Description = createColumn("description", "Description", () => {
  const row = useCashTransactionRow()
  return <td data-label="Description">{row.description ?? <span className="opMuted">—</span>}</td>
})

const Amount = createColumn("amount", "Amount", () => {
  const row = useCashTransactionRow()
  return <td data-label="Amount">{formatMinor(row.amount, coerceCashTransactionCurrency(row.currency))}</td>
})
Amount.Header = () => <th>Amount</th>

const CreatedBy = createColumn("created-by", "Created by", () => {
  const row = useCashTransactionRow()
  return <td data-label="Created by">{row.createdBy.name}</td>
})

export const CashTransactionsTable = Object.assign(CashTransactionsTableRoot, {
  Date,
  Customer,
  Description,
  Amount,
  CreatedBy,
  Actions: createActionsColumn(),
  Pagination: TablePagination,
}) satisfies CashTransactionsTableComponent
