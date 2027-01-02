import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter"

export function OrderStock({ order }: { order: { uid: number; weightReceived: number; weightUsed: number } }) {
  const remaining = order.weightReceived - order.weightUsed
  return (
    <div className="orderStock">
      <span>
        <strong>{remaining} g</strong> of {order.weightReceived} g
      </span>
      {order.weightReceived > 0 && (
        <Meter aria-label={"Remaining stock for order #" + order.uid} value={remaining} max={order.weightReceived}>
          <MeterTrack>
            <MeterIndicator />
          </MeterTrack>
        </Meter>
      )}
    </div>
  )
}

export function OrderState({ status }: { status: string }) {
  const complete = status === "COMPLETED"
  return (
    <span className="orderState" data-complete={complete}>
      {complete ? "Completed" : "Pending"}
    </span>
  )
}
