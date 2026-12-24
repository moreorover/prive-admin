import { DirectoryLayout } from "../../-components/directory-layout"
import "./sales.css"
export function HairSalesLayout({ isAdmin }: { isAdmin: boolean }) {
  return <DirectoryLayout isAdmin={isAdmin} title="Hair sales" />
}
