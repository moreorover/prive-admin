import { IconChevronLeft, IconChevronRight, IconSearch } from "@tabler/icons-react"
import { Input } from "@ui-sdk/react/input"
import {
  Pagination,
  PaginationList,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
  PaginationLink,
} from "@ui-sdk/react/pagination"

export function SearchBox({
  resource,
  placeholder,
  value,
  change,
}: {
  resource: string
  placeholder?: string
  value: string
  change: (v: string) => void
}) {
  const label = "Search " + resource
  return (
    <div className="customerSearch">
      <IconSearch size={16} />
      <Input
        name="search"
        type="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        onValueChange={change}
      />
    </div>
  )
}
export function Pages({
  page,
  count,
  size,
  change,
}: {
  page: number
  count: number
  size: number
  change: (n: number) => void
}) {
  const pages = Math.max(1, Math.ceil(count / size))
  return (
    <footer className="directoryPages">
      <span>{count ? (page - 1) * size + 1 + "–" + Math.min(page * size, count) + " of " + count : "0 results"}</span>
      {pages > 1 && (
        <Pagination aria-label="Results pages" page={page} pageCount={pages} onPageChange={(next) => change(next)}>
          <PaginationList>
            {({ items }) => (
              <>
                <PaginationItem>
                  <PaginationPrevious aria-label="Previous page">
                    <IconChevronLeft size={16} />
                  </PaginationPrevious>
                </PaginationItem>
                {items.map((item) => (
                  <PaginationItem key={item}>
                    {typeof item === "number" ? (
                      <PaginationLink page={item} />
                    ) : (
                      <PaginationEllipsis>…</PaginationEllipsis>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext aria-label="Next page">
                    <IconChevronRight size={16} />
                  </PaginationNext>
                </PaginationItem>
              </>
            )}
          </PaginationList>
        </Pagination>
      )}
    </footer>
  )
}
