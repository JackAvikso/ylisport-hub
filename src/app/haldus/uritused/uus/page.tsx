import { requireSystemAdmin } from "@/auth/session";
import { EventForm } from "./event-form";

export default async function NewEventPage() {
  await requireSystemAdmin();
  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">ÜRITUSED</span>
          <h1>Loo uus üritus</h1>
          <p>
            Üritus koondab osalejad, spordialad, registreeringud ja tulemused.
          </p>
        </div>
      </header>
      <EventForm />
    </>
  );
}
