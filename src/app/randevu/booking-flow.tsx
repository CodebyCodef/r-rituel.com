"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { ConfigService } from "@/config/booking";

type Slot = { start: string; end: string };
type Day = { date: string; slots: Slot[] };
type FieldIssue = "required" | "invalid" | "too_short" | "too_long";

type Booked = {
  booking: { startsAt: string; endsAt: string; status: string };
  manageUrl: string;
  created: boolean;
};

type Props = {
  services: ConfigService[];
  initialServiceId: string;
  timezone: string;
  /** Business-zone date the availability window starts at, computed on the server. */
  today: string;
  horizonDays: number;
};

const ERROR_COPY: Record<string, string> = {
  not_configured:
    "Randevu sistemi henüz bağlı değil. Yönetici Google erişimini eklemeli; bu bir kurulum eksiği.",
  upstream_error: "Takvime şu anda ulaşılamıyor. Biraz sonra tekrar deneyin.",
  unknown_service: "Bu seans bulunamadı. Başka bir seans seçin.",
  slot_not_available: "O saat az önce doldu. Listeden başka bir saat seçin.",
  slot_in_past: "O saat geçmişte kaldı. Yeni bir saat seçin.",
};

const FIELD_COPY: Record<FieldIssue, string> = {
  required: "Bu alan gerekli.",
  invalid: "Geçerli bir değer girin.",
  too_short: "Çok kısa.",
  too_long: "Çok uzun.",
};

function describeError(body: unknown): string {
  const code =
    typeof body === "object" && body !== null && "error" in body
      ? (body as { error?: { code?: string } }).error?.code
      : undefined;
  return (code ? ERROR_COPY[code] : undefined) ?? "Bir şeyler ters gitti. Lütfen tekrar deneyin.";
}

export function BookingFlow({
  services,
  initialServiceId,
  timezone,
  today,
  horizonDays,
}: Props) {
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [availability, setAvailability] = useState<Day[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, FieldIssue>>({});
  const [booked, setBooked] = useState<Booked | null>(null);

  const idempotencyKey = useRef<string | null>(null);
  const requestKey = () => (idempotencyKey.current ??= crypto.randomUUID());

  const { dayLabel, shortDayLabel, timeLabel, fullLabel } = useMemo(() => {
    const zone = { timeZone: timezone };
    return {
      dayLabel: new Intl.DateTimeFormat("tr-TR", { ...zone, day: "numeric", month: "long" }),
      shortDayLabel: new Intl.DateTimeFormat("tr-TR", { ...zone, weekday: "short" }),
      timeLabel: new Intl.DateTimeFormat("tr-TR", { ...zone, hour: "2-digit", minute: "2-digit" }),
      fullLabel: new Intl.DateTimeFormat("tr-TR", {
        ...zone,
        weekday: "long",
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  }, [timezone]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({
      service: serviceId,
      from: today,
      days: String(horizonDays),
    });

    setLoading(true);
    setLoadError(null);
    setAvailability(null);
    setSlot(null);
    setActiveDate(null);

    fetch(`/api/availability?${query.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) throw new Error(describeError(body));
        return body as { days: Day[] };
      })
      .then((body) => {
        setAvailability(body.days);
        setActiveDate(body.days[0]?.date ?? null);
      })
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setLoadError(cause instanceof Error ? cause.message : String(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [serviceId, today, horizonDays]);

  const service = services.find((candidate) => candidate.id === serviceId) ?? services[0];
  const slots = availability?.find((day) => day.date === activeDate)?.slots ?? [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!slot) return;

    const data = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    setFields({});

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": requestKey(),
        },
        body: JSON.stringify({
          serviceId,
          startsAt: slot.start,
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          topic: data.get("topic"),
        }),
      });

      const body: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const failure =
          typeof body === "object" && body !== null && "error" in body
            ? (body as { error?: { code?: string; fields?: Record<string, FieldIssue> } }).error
            : undefined;

        if (failure?.code === "invalid_input" && failure.fields) {
          setFields(failure.fields);
          setError("Formda düzeltilecek alan var.");
          return;
        }
        setError(describeError(body));
        return;
      }

      setBooked(body as Booked);
    } catch {
      setError("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  }

  if (booked) {
    return (
      <div className="step-block">
        <h2>Randevunuz alındı.</h2>
        <dl className="summary">
          <div>
            <dt>Seans</dt>
            <dd>{service?.name ?? serviceId}</dd>
          </div>
          <div>
            <dt>Tarih</dt>
            <dd>{fullLabel.format(new Date(booked.booking.startsAt))}</dd>
          </div>
          <div>
            <dt>Durum</dt>
            <dd>Onaylandı</dd>
          </div>
        </dl>
        <p className="notice">
          <strong>Davet e-postanızda.</strong>
          Randevu takvime işlendi; aynı e-postadaki bağlantıdan iptal edebilirsiniz.
        </p>
        <div className="btn-row">
          <Link className="btn btn--secondary" href={booked.manageUrl}>
            Randevuyu görüntüle
          </Link>
          <Link className="btn btn--primary" href="/">
            Ana sayfa
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flow">
      <div className="step-block">
        <h2>1. Seans</h2>
        <div className="service-choices">
          {services.map((candidate) => (
            <button
              key={candidate.id}
              type="button"
              className="choice"
              aria-pressed={candidate.id === serviceId}
              onClick={() => setServiceId(candidate.id)}
            >
              {candidate.name}
              <span>{candidate.durationMinutes} dakika</span>
            </button>
          ))}
        </div>
      </div>

      <div className="step-block">
        <h2>2. Gün ve saat</h2>

        {loading ? <p className="notice">Takvim okunuyor…</p> : null}
        {loadError ? <p className="notice">{loadError}</p> : null}

        {!loading && !loadError && (availability?.length ?? 0) === 0 ? (
          <p className="notice">
            Önümüzdeki {horizonDays} gün içinde boş saat görünmüyor. Daha sonra tekrar bakın.
          </p>
        ) : null}

        {availability && availability.length > 0 ? (
          <div className="day-list" role="group" aria-label="Gün seçin">
            {availability.map((day) => (
              <button
                key={day.date}
                type="button"
                className="day"
                aria-pressed={day.date === activeDate}
                onClick={() => {
                  setActiveDate(day.date);
                  setSlot(null);
                }}
              >
                {dayLabel.format(new Date(`${day.date}T12:00:00Z`))}
                <small>{shortDayLabel.format(new Date(`${day.date}T12:00:00Z`))}</small>
              </button>
            ))}
          </div>
        ) : null}

        {slots.length > 0 ? (
          <div className="slots" role="group" aria-label="Saat seçin">
            {slots.map((candidate) => (
              <button
                key={candidate.start}
                type="button"
                className="slot"
                aria-pressed={candidate.start === slot?.start}
                onClick={() => setSlot(candidate)}
              >
                {timeLabel.format(new Date(candidate.start))}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <form className="step-block" onSubmit={handleSubmit} noValidate>
        <h2>3. Bilgileriniz</h2>

        {error ? (
          <p className="notice" role="alert">
            {error}
          </p>
        ) : null}

        <div className="form-grid">
          <div className="input-group">
            <label htmlFor="name">Ad soyad</label>
            <input
              id="name"
              name="name"
              className="input"
              autoComplete="name"
              required
              aria-describedby={fields.name ? "name-error" : undefined}
            />
            {fields.name ? (
              <p className="input-error" id="name-error">
                {FIELD_COPY[fields.name]}
              </p>
            ) : null}
          </div>

          <div className="input-group">
            <label htmlFor="email">E-posta</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              required
              aria-describedby={fields.email ? "email-error" : undefined}
            />
            {fields.email ? (
              <p className="input-error" id="email-error">
                {FIELD_COPY[fields.email]}
              </p>
            ) : null}
          </div>

          <div className="input-group">
            <label htmlFor="phone">Telefon (isteğe bağlı)</label>
            <input id="phone" name="phone" className="input" autoComplete="tel" />
          </div>

          <div className="input-group wide">
            <label htmlFor="topic">Görüşmek istediğiniz konu (isteğe bağlı)</label>
            <textarea
              id="topic"
              name="topic"
              className="textarea"
              rows={3}
              aria-describedby={fields.topic ? "topic-error" : undefined}
            />
            {fields.topic ? (
              <p className="input-error" id="topic-error">
                {FIELD_COPY[fields.topic]}
              </p>
            ) : null}
          </div>
        </div>

        <div className="btn-row">
          <button className="btn btn--primary" type="submit" disabled={!slot || submitting}>
            {submitting ? "Gönderiliyor…" : slot ? "Randevuyu onayla" : "Önce bir saat seçin"}
          </button>
          {slot ? (
            <span className="t-small">
              {fullLabel.format(new Date(slot.start))} · {service?.durationMinutes} dk
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
