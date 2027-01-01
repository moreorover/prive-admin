import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { useState } from "react"

import { PageData } from "@/routes/-data/page-data"
import { trpc } from "@/utils/trpc"

import { entityDirectory } from "../../-data/directory"
import { useBankAccountActions } from "./-actions/bank-account-actions"
import { BankAccountPage } from "./-components/bank-account-id-page"

export const Route = createFileRoute("/_authenticated/legal-entities/$legalEntityId/bank-accounts/$bankAccountId")({
  component: RouteComponent,
  loader: async ({ context, params }) => {
    const [account] = await Promise.all([
      params.bankAccountId === "new"
        ? undefined
        : context.queryClient.ensureQueryData(trpc.bankAccounts.get.queryOptions({ id: params.bankAccountId })),
      context.queryClient.ensureQueryData(entityDirectory(context.queryClient)),
    ])
    if (account && account.legalEntityId !== params.legalEntityId)
      throw redirect({
        to: "/legal-entities/$legalEntityId/bank-accounts/$bankAccountId",
        params: { ...params, legalEntityId: account.legalEntityId },
        replace: true,
      })
  },
})

function RouteComponent() {
  const { bankAccountId, legalEntityId } = Route.useParams()
  const legalEntitiesDataQuery = useQuery(entityDirectory(Route.useRouteContext().queryClient))
  const legalEntitiesData = legalEntitiesDataQuery.data
  const bankAccountQuery = useQuery({
    ...trpc.bankAccounts.get.queryOptions({ id: bankAccountId }),
    enabled: bankAccountId !== "new",
  })
  const bankAccount = bankAccountQuery.data
  const [editing, setEditing] = useState<string | null>(null)
  const navigate = Route.useNavigate()
  const { create, update } = useBankAccountActions({
    bankAccountId: bankAccountId === "new" ? undefined : bankAccountId,
    onUpdated: (values) => {
      setEditing(null)
      if (values.legalEntityId !== legalEntityId)
        void navigate({
          to: "/legal-entities/$legalEntityId/bank-accounts/$bankAccountId",
          params: { legalEntityId: values.legalEntityId, bankAccountId },
          replace: true,
        })
    },
    onCreated: (values) => {
      navigate({
        to: "/legal-entities/$legalEntityId/bank-accounts",
        params: { legalEntityId: values.legalEntityId },
      })
    },
  })

  return (
    <PageData
      resource="bank account"
      queries={[legalEntitiesDataQuery, ...(bankAccountId === "new" ? [] : [bankAccountQuery])]}
    >
      <BankAccountPage
        key={legalEntityId + ":" + bankAccountId}
        editing={editing === bankAccountId}
        onEdit={(open) => {
          update.reset()
          setEditing(open ? bankAccountId : null)
        }}
        error={bankAccountId === "new" ? create.error?.message : update.error?.message}
        bankAccountId={bankAccountId}
        legalEntityId={legalEntityId}
        legalEntities={legalEntitiesData ?? []}
        bankAccount={bankAccount}
        createPending={create.isPending}
        updatePending={update.isPending}
        onCreate={(values) => create.mutate(values)}
        onUpdate={(values) => update.mutate(values)}
      />
    </PageData>
  )
}
