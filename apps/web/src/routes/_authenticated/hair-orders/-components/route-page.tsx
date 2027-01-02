import { DirectoryLayout } from "../../-components/directory-layout"
import "./orders.css"
export function HairOrdersLayout({ isAdmin }: { isAdmin: boolean }) {
  return <DirectoryLayout isAdmin={isAdmin} title="Hair orders" />
}
