import type { Customer, DetailProps } from "./appointment-detail-page"

type Appointment = NonNullable<DetailProps["detailData"]["appointment"]>

export function appointmentParticipants(appointment: Appointment) {
  const people = new Map<string, Customer & { role: string }>()
  function add(person: Customer, role: string) {
    const current = people.get(person.id)
    people.set(person.id, { id: person.id, name: person.name, role: current ? current.role + " / " + role : role })
  }
  add(appointment.client, "Client")
  add(appointment.master, "Master")
  for (const person of appointment.personnel) add({ id: person.personnelId, name: person.personnel.name }, "Personnel")
  return people
}
