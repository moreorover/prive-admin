import { IconCalendarEvent, IconChevronLeft, IconChevronRight, IconX, IconSearch } from "@tabler/icons-react"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle } from "@ui-sdk/react/popover"
import { SegmentedControl, SegmentedControlItem, SegmentedControlIndicator } from "@ui-sdk/react/segmented-control"
import dayjs from "dayjs"
import { useState } from "react"

import type { HairSalesSource } from "../-data/index-data"

export type Filters = {
  source: HairSalesSource
  searchValue: string
  month?: string
  onSearchChange: (next: Partial<{ source: HairSalesSource; search: string; month?: string; page: number }>) => void
}
export function SaleFilters({ source, searchValue, month, onSearchChange }: Filters) {
  return (
    <div className="salesTools">
      <SegmentedControl
        aria-label="Sale source"
        value={source}
        onValueChange={(value) => {
          if (value === "all" || value === "appointment" || value === "individual")
            onSearchChange({ source: value, page: 1 })
        }}
      >
        <SegmentedControlIndicator />
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="appointment">Appointment</SegmentedControlItem>
        <SegmentedControlItem value="individual">Individual</SegmentedControlItem>
      </SegmentedControl>
      <MonthFilter value={month} change={(value) => onSearchChange({ month: value, page: 1 })} />
      <div className="customerSearch">
        <IconSearch size={16} />
        <Input
          aria-label="Search hair sales"
          type="search"
          name="search"
          placeholder="Search client or order"
          value={searchValue}
          onValueChange={(value) => onSearchChange({ search: value, page: 1 })}
        />
      </div>
    </div>
  )
}
function MonthFilter({ value, change }: { value?: string; change: (month?: string) => void }) {
  const selected = dayjs(value ? value + "-01" : undefined)
  const [year, setYear] = useState(() => selected.year())
  const [open, setOpen] = useState(false)
  return (
    <div className="saleMonth">
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) setYear(selected.year())
          setOpen(next)
        }}
      >
        <PopoverTrigger
          aria-label={"Filter hair sales by month · " + (value ? selected.format("MMMM YYYY") : "All months")}
        >
          <IconCalendarEvent size={16} />
          {value ? selected.format("MMM YYYY") : "All months"}
        </PopoverTrigger>
        <PopoverContent className="monthPanel" sideOffset={5}>
          <div>
            <Button aria-label="Previous year" disabled={year <= 1} onClick={() => setYear(year - 1)}>
              <IconChevronLeft size={16} />
            </Button>
            <PopoverTitle>{year}</PopoverTitle>
            <Button aria-label="Next year" disabled={year >= 9999} onClick={() => setYear(year + 1)}>
              <IconChevronRight size={16} />
            </Button>
          </div>
          <div className="monthChoices">
            {Array.from({ length: 12 }, (_, i) => {
              const date = selected.month(i).year(year)
              const key = date.format("YYYY-MM")
              return (
                <Button
                  key={key}
                  aria-pressed={key === value}
                  aria-label={date.format("MMMM YYYY")}
                  onClick={() => {
                    change(key)
                    setOpen(false)
                  }}
                >
                  {date.format("MMM")}
                </Button>
              )
            })}
          </div>
          <Button
            onClick={() => {
              change()
              setOpen(false)
            }}
          >
            All months
          </Button>
        </PopoverContent>
      </Popover>
      {value && (
        <Button aria-label="Clear month" onClick={() => change()}>
          <IconX size={15} />
        </Button>
      )}
    </div>
  )
}
