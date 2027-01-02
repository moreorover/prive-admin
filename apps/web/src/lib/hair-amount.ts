export function hairAmount(weight: string, price: string, used = 0) {
  const [whole, fraction = ""] = price.split(/[.,]/)
  const total = Number(whole + fraction.padEnd(2, "0"))
  const weightError =
    /^\d+$/.test(weight) && Number.isSafeInteger(Number(weight))
      ? Number(weight) < used
        ? "Received weight cannot be less than the " + used + " g already used."
        : undefined
      : "Enter a whole number of grams."
  const priceError =
    /^\d+([.,]\d{0,2})?$/.test(price) && Number.isSafeInteger(total)
      ? undefined
      : "Enter a nonnegative amount with up to two decimal places."
  return { total, weightError, priceError }
}
