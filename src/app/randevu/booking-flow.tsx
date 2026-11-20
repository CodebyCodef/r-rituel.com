"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import type { ConfigService } from "@/config/booking";

type Slot = { start: string; end: string };
type Day = { date: string; slots: Slot[] };
type FieldIssue = "required" | "invalid" | "too_short" | "too_long";

type AvailabilityBody = { days: Day[]; demo?: boolean };

type Booked = {
  booking: { startsAt: string; endsAt: string; status: string };
  manageUrl: string;
  created: boolean;
  demo?: boolean;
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
  unknown_service: "Bu görüşme bulunamadı. Listeden başka bir tür seçin.",
  slot_not_available: "O saat az önce doldu. Listeden başka bir saat seçin.",
  slot_in_past: "O saat geçmişte kaldı. Yeni bir saat seçin.",
};

const FIELD_COPY: Record<FieldIssue, string> = {
  required: "Bu alan gerekli.",
  invalid: "Geçerli bir değer girin.",
  too_short: "Biraz daha yazın.",
  too_long: "Çok uzun.",
};

/** A problem described in two words cannot be prepared for; ten characters can. */
const MIN_PROBLEM_LENGTH = 10;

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
  const [demo, setDemo] = useState(false);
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
        return body as AvailabilityBody;
      })
      .then((body) => {
        setAvailability(body.days);
        setDemo(body.demo === true);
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

    const data = new FormData(event.currentTarget);
    const problem = String(data.get("topic") ?? "").trim();

    if (problem.length < MIN_PROBLEM_LENGTH) {
      setFields({ topic: problem.length === 0 ? "required" : "too_short" });
      setError(null);
      return;
    }

    if (!slot) {
      setFields({});
      setError("Önce listeden bir saat seçin.");
      return;
    }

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
          topic: problem,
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
    const isDemo = booked.demo === true;

    return (
      <div className="panel panel--done" aria-live="polite">
        <p className="panel__label">{isDemo ? "Örnek kayıt" : "Onaylandı"}</p>
        <h3 className="panel__done-title">Randevunuz alındı.</h3>

        <dl className="summary">
          <div>
            <dt>Görüşme</dt>
            <dd>{service?.name ?? serviceId}</dd>
          </div>
          <div>
            <dt>Tarih</dt>
            <dd>{fullLabel.format(new Date(booked.booking.startsAt))}</dd>
          </div>
          <div>
            <dt>Süre</dt>
            <dd>{service?.durationMinutes} dakika</dd>
          </div>
        </dl>

        {isDemo ? (
          <p className="notice">
            <strong>Bu bir örnek kayıttır.</strong>
            Google bağlantısı henüz kurulmadığı için saat gerçek takvime yazılmadı ve e-posta
            gönderilmedi. Bağlantı kurulduğunda aynı form gerçek randevu oluşturur.
          </p>
        ) : (
          <p className="notice">
            <strong>Davet e-postanızda.</strong>
            Randevu takvime işlendi; aynı e-postadaki bağlantıdan iptal edebilirsiniz.
          </p>
        )}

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
    <form
      className="panel"
      action="/api/bookings"
      method="post"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Randevu formu"
    >
      {demo ? (
        <p className="panel__demo" role="status">
          <strong>Örnek takvim.</strong> Google bağlantısı henüz yok; saatler örnektir ve seçtiğiniz
          randevu kaydedilmez.
        </p>
      ) : null}

      <div className="panel__cols">
        <div className="panel__ask">
          <div className="input-group">
            <label htmlFor="topic">Ne üzerine görüşmek istiyorsunuz?</label>
            <textarea
              id="topic"
              name="topic"
              className="textarea"
              rows={5}
              maxLength={1000}
              placeholder="Takıldığınız noktayı birkaç cümleyle yazın: ne oluyor, neyi çözmek istiyorsunuz?"
              aria-describedby={fields.topic ? "topic-hint topic-error" : "topic-hint"}
              aria-invalid={fields.topic ? true : undefined}
            />
            {fields.topic ? (
              <p className="input-error" id="topic-error">
                {FIELD_COPY[fields.topic]}
              </p>
            ) : (
              <p className="hint" id="topic-hint">
                Birkaç cümle yeterli. Görüşme buna göre hazırlanır.
              </p>
            )}
          </div>

          <div className="field-row">
            <div className="input-group">
              <label htmlFor="service">Görüşme türü</label>
              <select
                id="service"
                name="service"
                className="input"
                value={serviceId}
                onChange={(event) => setServiceId(event.target.value)}
              >
                {services.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name} · {candidate.durationMinutes} dk
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label htmlFor="phone">Telefon (isteğe bağlı)</label>
              <input id="phone" name="phone" type="tel" className="input" autoComplete="tel" />
            </div>
          </div>

          <div className="field-row">
            <div className="input-group">
              <label htmlFor="name">Ad soyad</label>
              <input
                id="name"
                name="name"
                className="input"
                autoComplete="name"
                required
                aria-invalid={fields.name ? true : undefined}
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
                aria-invalid={fields.email ? true : undefined}
                aria-describedby={fields.email ? "email-error" : undefined}
              />
              {fields.email ? (
                <p className="input-error" id="email-error">
                  {FIELD_COPY[fields.email]}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="panel__when">
          <p className="panel__label">Uygun saatler</p>

          {loading ? <p className="hint">Takvim okunuyor…</p> : null}
          {loadError ? (
            <p className="notice" role="alert">
              {loadError}
            </p>
          ) : null}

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
      </div>

      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}

      <div className="panel__foot">
        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? "Gönderiliyor…" : "Randevuyu al"}
        </button>
        <p className="hint" aria-live="polite">
          {slot
            ? `${fullLabel.format(new Date(slot.start))} · ${service?.durationMinutes} dk`
            : "Önce listeden bir saat seçin."}
        </p>
      </div>
    </form>
  );
}
