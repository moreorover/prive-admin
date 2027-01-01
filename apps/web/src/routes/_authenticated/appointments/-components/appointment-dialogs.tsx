import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogClose,
} from "@ui-sdk/react/alert-dialog"
import { Dialog } from "@ui-sdk/react/dialog"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Input } from "@ui-sdk/react/input"
import { Textarea } from "@ui-sdk/react/textarea"
import { useState } from "react"

import { transactionFormSchema } from "@/components/transactions/transaction-form-data"
import { formatMinor, CURRENCY_OPTIONS, isCurrency } from "@/lib/currency"
import { DialogFrame } from "@/routes/-components/dialog-frame"
import { FormActions } from "@/routes/-components/form-actions"

import type { DetailProps, DetailPanel } from "./appointment-detail-page"

import { HairForm } from "../../-components/hair-sale-form"
import { ChoiceField } from "../../../-components/desk-choice"
import { EditAppointmentForm } from "./appointment-edit-modals"
import { appointmentParticipants } from "./appointment-participants"
import { PickPersonnelModal } from "./pick-personnel-modal"
type Props = DetailProps & { appointment: NonNullable<DetailProps["detailData"]["appointment"]>; panel: DetailPanel }
const titles = {
  edit: "Edit appointment",
  master: "Change master",
  people: "Manage personnel",
  assign: "Assign hair",
  editHair: "Edit hair assignment",
  deleteHair: "Delete hair assignment",
  newTx: "New transaction",
  editTx: "Edit transaction",
  deleteTx: "Delete transaction",
}
function deletionDescription(panel: Extract<DetailPanel, { row: unknown }>, clientName: string) {
  return "amount" in panel.row
    ? [panel.row.customer?.name, panel.row.name, formatMinor(panel.row.amount, panel.row.currency)]
        .filter(Boolean)
        .join(" · ")
    : [
        panel.row.hairOrder ? "Order #" + panel.row.hairOrder.uid : clientName,
        panel.row.weightInGrams + " g",
        formatMinor(panel.row.soldFor, "EUR"),
      ].join(" · ")
}

function dialogDescription(panel: DetailPanel, a: Props["appointment"]) {
  if (panel.kind === "newTx" || panel.kind === "editTx") return a.name
  return panel.kind === "master" ? "Current master · " + a.master.name : a.client.name + " · " + a.salon.name
}

export function AppointmentDialogs(props: Props) {
  const { panel, appointment: a, pending, onPanel } = props
  const close = () => {
    if (!pending) onPanel(null)
  }
  const title = titles[panel.kind]
  if (panel.kind === "deleteTx" || panel.kind === "deleteHair") {
    return <DeleteAppointmentItem {...props} panel={panel} />
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogFrame title={title} description={dialogDescription(panel, a)} pending={pending}>
        {props.error && <p role="alert">{props.error}</p>}
        {panel.kind === "edit" ? (
          <EditAppointmentForm
            currentName={a.name}
            currentStartsAt={a.startsAt}
            availabilityMessage={props.availabilityMessage}
            busy={props.busy}
            onDateChange={props.onDateChange}
            loading={pending}
            onClose={close}
            onSubmit={(v) => props.onUpdateAppointment({ ...v, id: a.id })}
          />
        ) : panel.kind === "people" || panel.kind === "master" ? (
          <PickPersonnelModal {...props} />
        ) : panel.kind === "newTx" || panel.kind === "editTx" ? (
          <TransactionForm {...props} />
        ) : (
          <HairForm
            row={panel.kind === "editHair" ? panel.row : null}
            detailData={props.detailData}
            pending={pending}
            onUpdateHairAssigned={props.onUpdateHairAssigned}
            onCreate={(hairOrderId) =>
              props.onCreateHairAssigned({ hairOrderId, appointmentId: a.id, clientId: a.client.id })
            }
            close={close}
          />
        )}
      </DialogFrame>
    </Dialog>
  )
}
function TransactionForm({
  panel,
  appointment: a,
  detailData: d,
  pending,
  onCreateTransaction,
  onUpdateTransaction,
  onPanel,
}: Props) {
  const row = panel.kind === "editTx" ? panel.row : null
  const participants = appointmentParticipants(a)
  const choices = Array.from(participants.values(), ({ id, name, role }) => ({ id, name: name + " · " + role }))
  const [recipientId, setRecipientId] = useState("")
  const recipient = choices.find((option) => option.id === recipientId)
  const [name, setName] = useState(row?.name ?? "")
  const [notes, setNotes] = useState(row?.notes ?? "")
  const [amount, setAmount] = useState(row ? formatMinor(row.amount, row.currency).slice(1) : "")
  const [currency, setCurrency] = useState(row?.currency ?? d.txDefaultCurrency)
  const currencies = CURRENCY_OPTIONS.map((o) => ({ id: o.value, name: o.label }))
  const result = transactionFormSchema.safeParse({
    name,
    notes,
    amountMajor: amount.trim().replace(",", "."),
    currency,
  })
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!result.success || pending) return
        if (row) onUpdateTransaction({ ...result.data, id: row.id })
        else if (panel.kind === "newTx" && recipient)
          onCreateTransaction({ ...result.data, appointmentId: a.id, customerId: recipient.id })
      }}
    >
      {row ? (
        <div className="transactionRecipient">
          <span>Transaction for</span>
          <strong>
            {row.customer
              ? row.customer.name + " · " + (participants.get(row.customer.id)?.role ?? "No longer assigned")
              : "Unknown participant"}
          </strong>
        </div>
      ) : (
        <ChoiceField
          label="Transaction for"
          placeholder="Select participant"
          options={choices}
          value={recipient}
          change={(option) => setRecipientId(option.id)}
        />
      )}
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input name="name" value={name} onValueChange={setName} />
      </Field>
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <Input name="amount" required placeholder="0.00" value={amount} onValueChange={setAmount} />
      </Field>
      {amount && !result.success && <span role="alert">Enter a nonzero amount with up to two decimal places.</span>}
      <ChoiceField
        label="Currency"
        placeholder="Currency"
        options={currencies}
        value={currencies.find((o) => o.id === currency)}
        change={(o) => {
          if (isCurrency(o.id)) setCurrency(o.id)
        }}
      />
      <Field>
        <FieldLabel>Notes</FieldLabel>
        <Textarea name="notes" rows={3} value={notes} onValueChange={setNotes} />
      </Field>
      <FormActions
        pending={pending}
        disabled={!result.success || (!row && !recipient)}
        label={row ? "Save changes" : "Create transaction"}
        onClose={() => onPanel(null)}
      />
    </form>
  )
}

function DeleteAppointmentItem(props: Props & { panel: Extract<DetailPanel, { row: unknown }> }) {
  const { panel, appointment: a, pending, onPanel } = props
  const title = titles[panel.kind]
  const description = deletionDescription(panel, a.client.name)
  return (
    <AlertDialog
      open
      onOpenChange={(open, details) => {
        if (!open && !pending) {
          if (details.returnValue === "confirm") {
            details.cancel()
            if (panel.kind === "deleteTx") props.onDeleteTransaction(panel.row.id)
            else props.onDeleteHairAssigned(panel.row.id)
          } else onPanel(null)
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogTitle>{title}?</AlertDialogTitle>
        <AlertDialogDescription>{description}. This cannot be undone.</AlertDialogDescription>
        {props.error && <p role="alert">{props.error}</p>}
        <footer>
          <AlertDialogClose disabled={pending}>Cancel</AlertDialogClose>
          <AlertDialogClose
            className="danger"
            aria-busy={pending}
            disabled={pending}
            value="confirm"
            data-agent-confirm={title}
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogClose>
        </footer>
      </AlertDialogContent>
    </AlertDialog>
  )
}
