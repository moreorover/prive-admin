import { DirectoryLayout } from "../../-components/directory-layout"
export function CustomersLayout({ isAdmin }: { isAdmin: boolean }) {
  return <DirectoryLayout isAdmin={isAdmin} title="Customers" />
}
