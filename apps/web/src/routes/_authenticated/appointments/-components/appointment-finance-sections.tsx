import { Button, Card, Group, Stack, Text, Title } from "@mantine/core"
import { IconCash, IconPlus } from "@tabler/icons-react"

import { TransactionsTable, type TransactionRow } from "@/components/transactions/transactions-table"
import { formatMinor, type Currency } from "@/lib/currency"
import { formatPageRange } from "@/lib/resource-pagination"

import { APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE } from "../-data/appointment-detail-data"

export function AppointmentFinanceSection({
  txRows,
  totalsByCurrency,
  transactionsPage,
  transactionsTotalCount,
  transactionsTotalPages,
  showTransactionsPagination,
  canCreateFinance,
  canUpdateFinance,
  canDeleteFinance,
  onCreate,
  onEdit,
  onDelete,
  onPageChange,
}: {
  txRows: TransactionRow[]
  totalsByCurrency: Map<Currency, bigint>
  transactionsPage: number
  transactionsTotalCount: number
  transactionsTotalPages: number
  showTransactionsPagination: boolean
  canCreateFinance: boolean
  canUpdateFinance: boolean
  canDeleteFinance: boolean
  onCreate: () => void
  onEdit: (row: TransactionRow) => void
  onDelete: (row: TransactionRow) => void
  onPageChange: (page: number) => void
}) {
  return (
    <>
      <FinanceSummaryCard txRows={txRows} totalsByCurrency={totalsByCurrency} />
      <FinanceTransactionsCard
        txRows={txRows}
        transactionsPage={transactionsPage}
        transactionsTotalCount={transactionsTotalCount}
        transactionsTotalPages={transactionsTotalPages}
        showTransactionsPagination={showTransactionsPagination}
        canCreateFinance={canCreateFinance}
        canUpdateFinance={canUpdateFinance}
        canDeleteFinance={canDeleteFinance}
        onCreate={onCreate}
        onEdit={onEdit}
        onDelete={onDelete}
        onPageChange={onPageChange}
      />
    </>
  )
}

export function FinanceSummaryCard({
  txRows,
  totalsByCurrency,
}: {
  txRows: TransactionRow[]
  totalsByCurrency: Map<Currency, bigint>
}) {
  return (
    <Card withBorder>
      <Title order={5}>
        <Group gap={6}>
          <IconCash size={14} />
          Transactions Summary
        </Group>
      </Title>
      {txRows.length === 0 ? (
        <Text size="sm" c="dimmed">
          No transactions yet.
        </Text>
      ) : (
        <Group align="flex-start" gap="xl" wrap="wrap">
          <Stack gap="md">
            {Array.from(totalsByCurrency, ([currency, amount]) => (
              <Stack key={currency} gap={2}>
                <Text size="xs" c="dimmed" tt="uppercase">
                  {currency}
                </Text>
                <Text size="sm">
                  Current page total: <b>{formatMinor(amount, currency)}</b>
                </Text>
              </Stack>
            ))}
          </Stack>
        </Group>
      )}
    </Card>
  )
}

export function FinanceTransactionsCard({
  txRows,
  transactionsPage,
  transactionsTotalCount,
  transactionsTotalPages,
  showTransactionsPagination,
  canCreateFinance,
  canUpdateFinance,
  canDeleteFinance,
  onCreate,
  onEdit,
  onDelete,
  onPageChange,
}: {
  txRows: TransactionRow[]
  transactionsPage: number
  transactionsTotalCount: number
  transactionsTotalPages: number
  showTransactionsPagination: boolean
  canCreateFinance: boolean
  canUpdateFinance: boolean
  canDeleteFinance: boolean
  onCreate: () => void
  onEdit: (row: TransactionRow) => void
  onDelete: (row: TransactionRow) => void
  onPageChange: (page: number) => void
}) {
  return (
    <Card withBorder>
      <Group justify="space-between" mb="sm">
        <Stack gap={0}>
          <Title order={5}>Transactions</Title>
          <Text size="xs" c="dimmed">
            {formatPageRange({
              page: transactionsPage,
              pageSize: APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE,
              itemCount: txRows.length,
              totalCount: transactionsTotalCount,
            })}
          </Text>
        </Stack>
        {canCreateFinance && (
          <Button variant="subtle" size="xs" leftSection={<IconPlus size={12} />} onClick={onCreate}>
            New
          </Button>
        )}
      </Group>
      <TransactionsTable items={txRows}>
        <TransactionsTable.Customer />
        <TransactionsTable.Name />
        <TransactionsTable.Amount />
        {(canUpdateFinance || canDeleteFinance) && (
          <TransactionsTable.Actions
            onEdit={canUpdateFinance ? onEdit : undefined}
            onDelete={canDeleteFinance ? onDelete : undefined}
          />
        )}
        {showTransactionsPagination && (
          <TransactionsTable.Pagination
            page={transactionsPage}
            pageSize={APPOINTMENT_DETAIL_RESOURCE_PAGE_SIZE}
            itemCount={txRows.length}
            totalCount={transactionsTotalCount}
            onChange={onPageChange}
            label={`Page ${Math.min(transactionsPage, transactionsTotalPages)} of ${transactionsTotalPages}`}
          />
        )}
      </TransactionsTable>
    </Card>
  )
}
