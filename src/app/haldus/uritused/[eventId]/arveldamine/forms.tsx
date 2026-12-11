"use client";

import { useActionState, useState } from "react";
import { billingAmountInput } from "@/billing/money";
import type { BillingSportForm } from "@/billing/overview";
import { usePersistentFormSubmit } from "@/components/use-persistent-form-submit";
import { saveBillingPayment, saveBillingPrices } from "./actions";

export function BillingPricesForm({
  eventId,
  sportForm,
  commonPrice,
  sports,
}: {
  eventId: string;
  sportForm: BillingSportForm;
  commonPrice: number | null;
  sports: Array<{ id: string; name: string; priceCents: number | null }>;
}) {
  const title =
    sportForm === "individual" ? "Individuaalalad" : "Võistkonnaalad";
  const unit = sportForm === "individual" ? "osaluse" : "võistkonna";
  const [useCommonPrice, setUseCommonPrice] = useState(commonPrice !== null);
  const [state, action, pending] = useActionState(
    saveBillingPrices.bind(null, eventId, sportForm),
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form className="billing-prices-form" action={action} onSubmit={onSubmit}>
      <h3>{title}</h3>
      <label className="checkbox-label">
        <input
          type="checkbox"
          name="useCommonPrice"
          checked={useCommonPrice}
          onChange={(event) => setUseCommonPrice(event.target.checked)}
        />
        Kõigile sama hind
      </label>
      <label hidden={!useCommonPrice} className="billing-price-field">
        Ühine hind {unit} kohta (€)
        <input
          name="commonPrice"
          inputMode="decimal"
          defaultValue={billingAmountInput(commonPrice)}
          disabled={!useCommonPrice}
          required={useCommonPrice}
        />
      </label>
      <div hidden={useCommonPrice} className="billing-sport-prices">
        {sports.length ? (
          sports.map((sport) => (
            <label key={sport.id} className="billing-price-field">
              {sport.name}
              <input
                name={`price-${sport.id}`}
                inputMode="decimal"
                disabled={useCommonPrice}
                aria-label={`${sport.name} – hind ${unit} kohta eurodes`}
                defaultValue={billingAmountInput(sport.priceCents)}
              />
            </label>
          ))
        ) : (
          <p>Selle liigi alasid pole veel lisatud.</p>
        )}
      </div>
      <div>
        <button className="primary-button" disabled={pending}>
          {pending ? "Salvestan…" : "Salvesta hinnad"}
        </button>
      </div>
      {state.error ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}

export function BillingPaymentForm({
  eventId,
  schoolId,
  schoolName,
  receivedCents,
}: {
  eventId: string;
  schoolId: string;
  schoolName: string;
  receivedCents: number;
}) {
  const [state, action, pending] = useActionState(
    saveBillingPayment.bind(null, eventId, schoolId),
    {},
  );
  const onSubmit = usePersistentFormSubmit(action);
  return (
    <form className="billing-payment-form" action={action} onSubmit={onSubmit}>
      <div>
        <input
          name="received"
          inputMode="decimal"
          required
          aria-label={`${schoolName} – laekunud summa eurodes`}
          defaultValue={billingAmountInput(receivedCents)}
        />
        <button className="secondary-button" disabled={pending}>
          {pending ? "Salvestan…" : "Salvesta"}
        </button>
      </div>
      {state.error ? (
        <small className="form-error" role="alert">
          {state.error}
        </small>
      ) : null}
      {state.success ? (
        <small className="form-success" role="status">
          {state.success}
        </small>
      ) : null}
    </form>
  );
}
