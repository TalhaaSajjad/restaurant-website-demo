import React, { useEffect, useState } from 'react';
import { Calendar, Check, Clock, Phone, Users, X } from 'lucide-react';
import { CAFEELA_INFO, SEATING_ZONES, type SeatingZone } from '../data/restaurantData';
import { CinematicButton } from './CinematicButton';

interface ReservationModalProps {
  open: boolean;
  initialZone?: SeatingZone['id'];
  onClose: () => void;
}

const TIME_SLOTS = ['13:00', '14:30', '19:30', '20:30', '21:30', '22:30'];

export function ReservationModal({
  open,
  initialZone = 'shahbaz',
  onClose,
}: ReservationModalProps) {
  const [zone, setZone] = useState<SeatingZone['id']>(initialZone);
  const [guests, setGuests] = useState<number>(4);
  const [date, setDate] = useState<string>('2026-12-20');
  const [time, setTime] = useState<string>('20:30');
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setZone(initialZone);
    }
  }, [open, initialZone]);

  if (!open) return null;

  const selectedZone = SEATING_ZONES.find((z) => z.id === zone) ?? SEATING_ZONES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name for the table booking.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    setError('');
    const code = `CFD-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmationCode(code);
  };

  const handleResetAndClose = () => {
    setConfirmationCode(null);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="glass-panel relative w-full max-w-2xl rounded-xl p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-medium text-[#E6B34B]">
              Cafeela · {CAFEELA_INFO.branch}
            </p>
            <h2
              id="reservation-modal-title"
              className="mt-1 font-display text-3xl font-semibold text-[#FAF6F0]"
            >
              {confirmationCode ? 'Table Reserved' : 'Reserve a Table at Cafeela'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close reservation dialog"
            className="rounded-lg border border-white/15 bg-white/[0.04] p-2 text-[#C2B7AE] hover:border-[#D62828]/70 hover:text-[#FAF6F0] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmationCode ? (
          <div className="py-6 space-y-6">
            <div className="flex items-start gap-4 rounded-xl border border-[#D62828]/50 bg-white/[0.04] p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#D62828] text-[#FAF6F0]">
                <Check className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#FAF6F0]">
                  We look forward to hosting {name}.
                </p>
                <p className="text-sm text-[#C2B7AE]">
                  Reservation held for {guests} {guests === 1 ? 'guest' : 'guests'} on {date} at{' '}
                  {time}. Confirmation SMS sent to {phone}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-white/10 py-4 text-sm">
              <div>
                <span className="block text-xs text-[#A69B92]">Booking Code</span>
                <span className="font-mono tabular-nums font-medium text-[#E6B34B]">
                  {confirmationCode}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#A69B92]">Dining Area</span>
                <span className="font-medium text-[#FAF6F0]">{selectedZone.name}</span>
              </div>
              <div>
                <span className="block text-xs text-[#A69B92]">Direct Desk</span>
                <span className="font-mono tabular-nums font-medium text-[#FAF6F0]">
                  021-111-112-999
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <CinematicButton variant="secondary" onClick={() => setConfirmationCode(null)}>
                Edit Booking
              </CinematicButton>
              <CinematicButton variant="primary" onClick={handleResetAndClose}>
                Done
              </CinematicButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="space-y-2.5">
              <span className="block text-xs font-medium text-[#C2B7AE]">
                Choose Dining Area
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SEATING_ZONES.map((item) => {
                  const active = item.id === zone;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setZone(item.id)}
                      className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D62828] bg-[#D62828]/15'
                          : 'border-white/10 bg-white/[0.03] hover:border-[#E6B34B]/40'
                      }`}
                    >
                      <span className="block text-sm font-semibold text-[#FAF6F0]">
                        {item.name}
                      </span>
                      <span className="mt-1 block text-xs text-[#A69B92]">
                        {item.capacity}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#C2B7AE]">
                  <Users className="h-3.5 w-3.5 text-[#E6B34B]" />
                  Guests
                </span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2.5 text-sm text-[#FAF6F0] focus:border-[#D62828] focus:outline-none"
                >
                  {[2, 4, 6, 8, 10, 12, 16].map((n) => (
                    <option key={n} value={n}>
                      {n} Guests
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#C2B7AE]">
                  <Calendar className="h-3.5 w-3.5 text-[#E6B34B]" />
                  Date
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2.5 text-sm text-[#FAF6F0] font-mono tabular-nums focus:border-[#D62828] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#C2B7AE]">
                  <Clock className="h-3.5 w-3.5 text-[#E6B34B]" />
                  Time Slot
                </span>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3 py-2.5 text-sm text-[#FAF6F0] font-mono tabular-nums focus:border-[#D62828] focus:outline-none"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-xs font-medium text-[#C2B7AE]">
                  Guest Name
                </span>
                <input
                  type="text"
                  placeholder="Hamza Tariq"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#C2B7AE]">
                  <Phone className="h-3.5 w-3.5 text-[#E6B34B]" />
                  Mobile Number
                </span>
                <input
                  type="tel"
                  placeholder="0321-0000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3.5 py-2.5 text-sm text-[#FAF6F0] font-mono tabular-nums placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-medium text-[#C2B7AE]">
                Pre-Order Karahi or Special Request (Optional)
              </span>
              <input
                type="text"
                placeholder="e.g. Mutton White Karahi ready on arrival, birthday table"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#150E10] px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-[#70645E] focus:border-[#D62828] focus:outline-none"
              />
            </label>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#F59E0B]">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <p className="text-xs text-[#A69B92]">
                {selectedZone.name} · Direct Helpline: {CAFEELA_INFO.phones}
              </p>
              <div className="flex items-center gap-3">
                <CinematicButton variant="outline" onClick={handleResetAndClose}>
                  Cancel
                </CinematicButton>
                <CinematicButton type="submit" variant="primary">
                  Confirm Table
                </CinematicButton>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
